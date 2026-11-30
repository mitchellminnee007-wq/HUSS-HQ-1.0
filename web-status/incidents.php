<?php
// Shared by the authenticated publisher, public read API and independent CLI monitor.
if (isset($_SERVER['SCRIPT_FILENAME']) && realpath($_SERVER['SCRIPT_FILENAME']) === __FILE__) { http_response_code(404); exit; }
function incident_catalog() {
    return array(
        'heartbeat_missing' => array('critical', 'Bot heartbeat missing', 'The bot has stopped reporting. Check the bot host and status publishing connection.'),
        'discord_disconnected' => array('critical', 'Bot disconnected from Discord', 'Check the bot process, network and Discord connection.'),
        'feature_unavailable' => array('critical', 'A required feature is unavailable', 'Check startup logs for a module loading failure.'),
        'discord_access' => array('critical', 'Discord authorization failed', 'A request returned 401 or 403. Check webhook credentials and bot permissions.'),
        'discord_errors' => array('warning', 'Discord requests are failing', 'Inspect /health and bot logs for the affected operation.'),
        'interaction_errors' => array('warning', 'Command responses are failing', 'Inspect response delays and interaction errors in the bot logs.'),
        'notification_errors' => array('warning', 'Notifications could not be delivered', 'Check recipient access, DM settings and notification logs.'),
        'tts_errors' => array('warning', 'Voice synthesis errors', 'Check the TTS service and voice connection.'),
        'discord_throttling' => array('warning', 'Repeated Discord throttling', 'Check queue delays and rate-limit diagnostics before retrying work.'),
        'event_loop_delay' => array('warning', 'Bot processing is delayed', 'Inspect CPU usage and blocking work on the bot host.'),
        'war_poll' => array('warning', 'War information needs attention', 'Check War API connectivity and the last successful poll.'),
        'rollover_attention' => array('critical', 'Rollover needs manual attention', 'Inspect /warflow status and failed actions. Do not restart rollover blindly.')
    );
}
function incident_prefix() { return "<?php http_response_code(404); exit; ?>\n"; }
function incident_read($path) {
    if (!is_file($path)) return array();
    $f = @fopen($path, 'rb');
    if (!$f || !flock($f, LOCK_SH)) throw new Exception('Monitoring storage unavailable');
    $raw = stream_get_contents($f); flock($f, LOCK_UN); fclose($f);
    $data = json_decode(substr($raw, strlen(incident_prefix())), true);
    if (!is_array($data)) throw new Exception('Monitoring storage invalid');
    return $data;
}
function incident_write($f, $data) {
    $raw = incident_prefix() . json_encode($data);
    rewind($f);
    if (fwrite($f, $raw) !== strlen($raw) || !ftruncate($f, strlen($raw)) || !fflush($f)) throw new Exception('Monitoring storage write failed');
}
function incident_signals($signals) {
    if (!is_array($signals) || count($signals) > 20) throw new Exception('Invalid signals');
    $catalog = incident_catalog(); $result = array();
    foreach ($signals as $signal) {
        if (!is_array($signal) || !isset($signal['code'], $signal['count']) || !is_string($signal['code']) || !isset($catalog[$signal['code']]) || $signal['code'] === 'heartbeat_missing' || !is_int($signal['count']) || $signal['count'] < 1 || $signal['count'] > 1000000) throw new Exception('Invalid signal');
        $result[$signal['code']] = array('code' => $signal['code'], 'count' => $signal['count']);
    }
    return array_values($result);
}
function incident_reduce($state, $snapshot, $now) {
    $entries = isset($state['entries']) ? $state['entries'] : array();
    $received = isset($snapshot['receivedAt']) ? $snapshot['receivedAt'] : 0;
    $stale = !$received || $now - $received > 60;
    $signals = isset($snapshot['snapshot']['signals']) ? $snapshot['snapshot']['signals'] : array();
    // A legacy publisher cannot prove feature incidents recovered.
    $known = isset($snapshot['snapshot']['signals']);
    $active = array();
    if ($stale) $active['heartbeat_missing'] = 1;
    else {
        foreach ($signals as $signal) $active[$signal['code']] = $signal['count'];
        if (empty($snapshot['snapshot']['connected'])) $active['discord_disconnected'] = 1;
    }
    foreach (incident_catalog() as $code => $definition) {
        $old = isset($entries[$code]) ? $entries[$code] : null;
        if (isset($active[$code])) {
            if (!$old || $old['status'] === 'recovered') $old = array('code' => $code, 'status' => 'open', 'firstSeen' => $now, 'generation' => $old ? $old['generation'] + 1 : 1, 'peakCount' => 0);
            $old['lastSeen'] = $now; $old['clean'] = 0;
            $old['peakCount'] = max($old['peakCount'], $active[$code]);
            $entries[$code] = $old;
        } elseif ($old && $old['status'] === 'open' && !$stale && ($known || $code === 'heartbeat_missing') && (!isset($state['lastObservation']) || $state['lastObservation'] !== $received)) {
            $old['clean'] = isset($old['clean']) ? $old['clean'] + 1 : 1;
            if ($old['clean'] >= 3) { $old['status'] = 'recovered'; $old['recoveredAt'] = $now; }
            $entries[$code] = $old;
        }
    }
    return array('entries' => $entries, 'lastObservation' => $received, 'updatedAt' => $now);
}
function incident_reconcile($dir, $now) {
    // Serialize reconciliation before reading the latest snapshot; older requests cannot overwrite newer state.
    $f = @fopen($dir . '/incidents-store.php', 'c+b');
    if (!$f || !flock($f, LOCK_EX)) throw new Exception('Incident storage unavailable');
    try {
        $raw = stream_get_contents($f);
        $state = $raw ? json_decode(substr($raw, strlen(incident_prefix())), true) : array();
        if (!is_array($state)) throw new Exception('Incident storage invalid');
        $state = incident_reduce($state, incident_read($dir . '/snapshot.php'), $now);
        incident_write($f, $state);
    } finally { flock($f, LOCK_UN); fclose($f); }
    return $state;
}
function incident_public($state) {
    $result = array();
    foreach (isset($state['entries']) ? $state['entries'] : array() as $code => $entry) {
        $catalog = incident_catalog(); if (!isset($catalog[$code])) continue;
        $entry['severity'] = $catalog[$code][0]; $entry['title'] = $catalog[$code][1]; $entry['action'] = $catalog[$code][2];
        unset($entry['clean'], $entry['generation']); $result[] = $entry;
    }
    return $result;
}
