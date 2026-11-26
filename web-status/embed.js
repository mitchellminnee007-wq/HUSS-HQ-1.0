// Load this script from the original status website on the second website.
// The frame uses the original API and history; no secret belongs in this script.
(() => {
  const script = document.currentScript;
  if (!script?.parentNode) return;
  const statusURL = new URL('./', script.src);
  if (!['https:', 'http:'].includes(statusURL.protocol)) return;
  const frameURL = new URL(statusURL);
  frameURL.searchParams.set('embed', '1');
  if (window.location.origin !== 'null') frameURL.searchParams.set('parentOrigin', window.location.origin);
  const wrapper = document.createElement('div');
  wrapper.className = 'huss-status-embed';
  const frame = document.createElement('iframe');
  frame.title = script.dataset.title || 'HUSS bot status';
  frame.src = frameURL.href;
  frame.loading = 'lazy';
  frame.referrerPolicy = 'no-referrer';
  frame.style.cssText = 'display:block;width:100%;height:840px;border:0;border-radius:12px;';
  const fallback = document.createElement('a');
  fallback.href = statusURL.href;
  fallback.target = '_blank';
  fallback.rel = 'noopener noreferrer';
  fallback.textContent = script.dataset.linkLabel || 'Open full status';
  fallback.style.cssText = 'display:inline-block;margin-top:8px;';
  wrapper.append(frame, fallback);
  function onMessage(event) {
    if (!frame.isConnected) { window.removeEventListener('message', onMessage); return; }
    if (event.origin !== statusURL.origin || event.source !== frame.contentWindow) return;
    if (event.data?.type !== 'huss-status:resize' || !Number.isFinite(event.data.height)) return;
    frame.style.height = Math.max(240, Math.min(12000, Math.ceil(event.data.height))) + 'px';
  }
  window.addEventListener('message', onMessage);
  script.parentNode.insertBefore(wrapper, script);
})();
