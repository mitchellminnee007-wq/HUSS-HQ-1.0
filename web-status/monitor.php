<?php
// Run once per minute on the WEBSITE host, never on the bot VPS.
// CLI only: an HTTP visitor cannot trigger a DM or read configuration.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__ . '/incidents.php';
function monitor_save($dir, $state) {
    $f = @fopen($dir . '/monitor-state.php', 'c+b');
    if (!$f || !flock($f, LOCK_EX)) throw new Exception('Monitor storage unavailable');
    try { incident_write($f, $state); } finally { flock($f, LOCK_UN); fclose($f); }
}
function monitor_tick($dir, $config, $send, $now) {
    $f = @fopen($dir . '/monitor-lock.php', 'c+b');
    if (!$f || !flock($f, LOCK_EX | LOCK_NB)) throw new Exception('Monitor already running or storage unavailable');
    try {
        $state = incident_read($dir . '/monitor-state.php');
        if (!is_array($state)) throw new Exception('Monitor state invalid');
        $state['lastRun'] = $now;
        $incidents = incident_reconcile($dir, $now);
        if (empty($config['monitor_enabled'])) { $state['delivery'] = 'not_configured'; monitor_save($dir, $state); return $state; }
        $pending = array(); $catalog = incident_catalog();
        foreach ($incidents['entries'] as $code => $entry) {
            $version = $entry['generation'] . ':' . $entry['status'];
            if (isset($state['sent'][$code]) && $state['sent'][$code] === $version) continue;
            // Report even a short incident that recovered between cron runs.
            $pending[$code] = array('version' => $version, 'entry' => $entry);
        }
        if (!$pending) { if (!isset($state['delivery']) || $state['delivery'] === 'not_configured') $state['delivery'] = 'ready'; monitor_save($dir, $state); return $state; }
        if (isset($state['lastAttempt']) && $now - $state['lastAttempt'] < 300 && isset($state['delivery']) && $state['delivery'] === 'failed') { monitor_save($dir, $state); return $state; }
        $lines = array('HUSS developer status'); $versions = array();
        foreach ($pending as $code => $change) {
            $entry = $change['entry'];
            $lines[] = strtoupper($entry['status'] === 'recovered' ? 'recovered' : $catalog[$code][0]) . ': ' . $catalog[$code][1] . "\nFirst seen: " . gmdate('m-d H:i:s', $entry['firstSeen']) . ' UTC';
            $versions[$code] = $change['version'];
        }
        $body = implode("\n\n", $lines) . "\n\nhttps://status.tiebocroons.be/";
        // One bounded message per sweep, with retries retaining the same nonce.
        if (strlen($body) > 2000) throw new Exception('Alert exceeds message limit');
        $nonce = substr(hash('sha256', json_encode($versions)), 0, 24);
        $state['lastAttempt'] = $now;
        try {
            $state['route'] = $send($body, $nonce, $config);
            foreach ($pending as $code => $change) $state['sent'][$code] = $change['version'];
            $state['delivery'] = 'sent'; $state['lastSent'] = $now;
        } catch (Exception $e) { $state['delivery'] = 'failed'; }
        monitor_save($dir, $state);
        return $state;
    } finally { flock($f, LOCK_UN); fclose($f); }
}
function monitor_notify($body, $nonce, $config, $discord = 'monitor_discord', $mailer = 'mail') {
    try { $discord($body, $nonce, $config); return 'discord_sent'; }
    catch (Exception $e) {
        $email = isset($config['monitor_email']) ? $config['monitor_email'] : '';
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n]/', $email)) throw new Exception('No email fallback configured');
        // true means accepted by the hosting mail system, not confirmed inbox delivery.
        if (!$mailer($email, 'HUSS developer alert', $body, "Content-Type: text/plain; charset=UTF-8")) throw new Exception('Email fallback rejected');
        return 'email_accepted';
    }
}
function monitor_discord($body, $nonce, $config) {
    if (!function_exists('curl_init')) throw new Exception('PHP curl required');
    $token = isset($config['monitor_discord_token']) && is_string($config['monitor_discord_token']) ? trim($config['monitor_discord_token']) : '';
    $recipient = isset($config['monitor_discord_user_id']) ? $config['monitor_discord_user_id'] : '';
    if (strlen($token) < 30 || strpos($token, 'REPLACE_') === 0 || preg_match('/\s/', $token) || !preg_match('/^\d{17,20}$/', $recipient)) throw new Exception('Invalid monitor configuration');
    $request = function($route, $payload) use ($token) {
        $ch = curl_init('https://discord.com/api/v10' . $route);
        curl_setopt_array($ch, array(CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 10,
            CURLOPT_HTTPHEADER => array('Authorization: Bot ' . $token, 'Content-Type: application/json'), CURLOPT_POSTFIELDS => json_encode($payload)));
        $raw = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
        if ($code < 200 || $code >= 300 || !is_string($raw)) throw new Exception('Discord delivery failed');
        $data = json_decode($raw, true); if (!isset($data['id']) || !preg_match('/^\d+$/', $data['id'])) throw new Exception('Invalid Discord response');
        return $data;
    };
    $dm = $request('/users/@me/channels', array('recipient_id' => $recipient));
    $request('/channels/' . $dm['id'] . '/messages', array('content' => $body, 'allowed_mentions' => array('parse' => array()), 'nonce' => $nonce, 'enforce_nonce' => true));
}
if (realpath($_SERVER['SCRIPT_FILENAME']) === __FILE__) {
    try {
        $config = is_file(__DIR__ . '/config.php') ? require __DIR__ . '/config.php' : array();
        if (isset($argv[1]) && in_array($argv[1], array('--test', '--test-email'))) {
            $body = 'TEST ONLY: HUSS developer alerts are configured. No incident, role change or rollover was started.';
            $nonce = substr(hash('sha256', uniqid('', true)), 0, 24);
            $route = $argv[1] === '--test-email'
                ? monitor_notify($body, $nonce, $config, function() { throw new Exception('Test email fallback'); })
                : monitor_notify($body, $nonce, $config);
            echo 'Test: ' . $route . PHP_EOL; exit;
        }
        $result = monitor_tick(__DIR__, $config, 'monitor_notify', time());
        echo 'Monitor: ' . $result['delivery'] . PHP_EOL;
        exit(in_array($result['delivery'], array('failed', 'not_configured')) ? 1 : 0);
    } catch (Exception $e) { fwrite(STDERR, "Monitor failed; check configuration and storage permissions.\n"); exit(1); }
}
