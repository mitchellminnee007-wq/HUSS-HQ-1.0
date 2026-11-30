// Only known route structures are retained. Never log raw paths, URLs or tokens.
const routes = [
  /^\/channels\/[^/]+(\/messages(\/[^/]+(\/reactions(\/[^/]+(\/[^/]+)?)?)?)?|\/thread-members(\/[^/]+)?|\/threads(\/archived\/(public|private))?|\/permissions\/[^/]+|\/typing|\/pins(\/[^/]+)?)?$/,
  /^\/guilds\/[^/]+(\/members(\/[^/]+(\/roles\/[^/]+)?)?|\/roles(\/[^/]+)?|\/channels|\/threads\/active)?$/,
  /^\/webhooks\/[^/]+(\/[^/]+(\/messages\/[^/]+)?)?$/,
  /^\/interactions\/[^/]+\/[^/]+\/callback$/,
  /^\/applications\/[^/]+\/commands(\/[^/]+)?$/,
];
function safeRoute(request) {
  const raw = String(request?.route || request?.path || '');
  // REST events provide a route/path, not a URL. Reject unexpected input.
  const path = raw.split(/[?#]/, 1)[0];
  if (!routes.some(pattern => pattern.test(path))) return '/:redacted';
  const parts = path.split('/').slice(1);
  parts[1] = ':id';
  if (parts[0] === 'webhooks' || parts[0] === 'interactions') {
    if (parts[2]) parts[2] = ':token';
    if (parts[0] === 'webhooks' && parts[4]) parts[4] = ':id';
  } else {
    for (let index = 3; index < parts.length; index += 2) {
      if (parts[index - 1] === 'threads' && ['active', 'archived'].includes(parts[index])) continue;
      parts[index] = ':id';
    }
    // Emoji and user IDs in reaction routes are both dynamic values.
    if (parts[4] === 'reactions') {
      if (parts[5]) parts[5] = ':emoji';
      if (parts[6]) parts[6] = ':id';
    }
  }
  return '/' + parts.join('/');
}
function number(value) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}
function details(request, response) {
  const header = name => response?.headers?.get?.(name);
  const method = String(request?.method || '').toUpperCase();
  const scope = response ? header('x-ratelimit-scope') : request?.scope;
  const global = response ? header('x-ratelimit-global') === 'true' || scope === 'global' : request?.global === true;
  const retry = number(response ? header('retry-after') : request?.retryAfter);
  const reset = number(response ? header('x-ratelimit-reset-after') : request?.timeToReset);
  return {
    method: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'].includes(method) ? method : 'UNKNOWN',
    route: safeRoute(request),
    scope: global ? 'global' : ['user', 'shared'].includes(scope) ? scope : 'unknown',
    global,
    retryAfterMs: retry === null ? null : Math.ceil(retry * (response ? 1000 : 1)),
    resetAfterMs: reset === null ? null : Math.ceil(reset * (response ? 1000 : 1)),
    limit: number(response ? header('x-ratelimit-limit') : request?.limit),
    remaining: response ? number(header('x-ratelimit-remaining')) : null,
  };
}
module.exports = { safeRoute, details };
