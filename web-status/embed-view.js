// Runs on the original status website, inside the other website's iframe.
(() => {
  const params = new URLSearchParams(window.location.search);
  if (params.get('embed') !== '1') return;
  document.body.classList.add('embedded');
  const brand = document.querySelector('.brand');
  if (brand) {
    brand.target = '_blank';
    brand.rel = 'noopener noreferrer';
    brand.setAttribute('aria-label', 'Open the full HUSS status page in a new tab');
  }
  let parentOrigin;
  try {
    const url = new URL(params.get('parentOrigin'));
    if (!['https:', 'http:'].includes(url.protocol) || url.origin !== params.get('parentOrigin')) return;
    parentOrigin = url.origin;
  } catch { return; }
  if (window.parent === window) return;
  const main = document.querySelector('main');
  if (!main) return;
  let previous = 0;
  function resize() {
    const height = Math.ceil(main.getBoundingClientRect().height) + 2;
    if (height === previous) return;
    previous = height;
    window.parent.postMessage({type: 'huss-status:resize', height}, parentOrigin);
  }
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(main);
  window.addEventListener('resize', resize);
  window.addEventListener('load', resize);
  resize();
})();
