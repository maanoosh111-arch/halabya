window.__halabiyaDeferredPrompt = null;
window.addEventListener('beforeinstallprompt', function (e) {
  e.preventDefault();
  window.__halabiyaDeferredPrompt = e;
});
