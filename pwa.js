// Installable app: service worker, install button, and a hint for iPhone users.
const topLevel = (() => { try { return window.top === window; } catch (e) { return false; } })();
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && topLevel) navigator.serviceWorker.register('sw.js').catch(() => {});
(() => {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const box = document.getElementById('install'); if (!box || standalone || !topLevel) return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let deferred = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); deferred = e;
    box.hidden = false; box.innerHTML = '<button class="btn p" id="install-btn">Install the app</button><small>Plays offline, full screen, from your home screen.</small>';
    document.getElementById('install-btn').onclick = async () => { deferred.prompt(); await deferred.userChoice; deferred = null; box.hidden = true; };
  });
  if (ios && location.protocol.startsWith('http')) { box.hidden = false; box.innerHTML = '<small><b>Install on iPhone or iPad:</b> in Safari, tap the Share button, then <b>Add to Home Screen</b>.</small>'; }
})();
