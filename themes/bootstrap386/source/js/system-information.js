(function () {
  'use strict';

  const panel = document.getElementById('sidebar-system-information');
  if (!panel) return;

  const clock = panel.querySelector('[data-system-clock]');
  const network = panel.querySelector('[data-system-network]');
  const agent = navigator.userAgent;

  function operatingSystem() {
    if (/iPad/.test(agent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'iPadOS';
    if (/iPhone|iPod/.test(agent)) return 'iOS';
    if (/CrOS/.test(agent)) return 'ChromeOS';
    if (/Android/.test(agent)) return 'Android';
    if (/Windows/.test(agent)) return 'Windows';
    if (/Macintosh|Mac OS X/.test(agent)) return 'macOS';
    if (/Linux/.test(agent)) return 'Linux';
    return 'Unknown';
  }

  function browserName() {
    if (/Edg(?:e|A|iOS)?\//.test(agent)) return 'Edge';
    if (/(?:OPR|OPiOS|Opera)\//.test(agent)) return 'Opera';
    if (/SamsungBrowser\//.test(agent)) return 'Samsung Internet';
    if (/(?:Firefox|FxiOS)\//.test(agent)) return 'Firefox';
    if (/Chromium\//.test(agent)) return 'Chromium';
    if (/(?:Chrome|CriOS)\//.test(agent)) return 'Chrome';
    if (/Safari\//.test(agent)) return 'Safari';
    return 'Unknown';
  }

  function updateScreen() {
    const { width, height, colorDepth } = window.screen;
    panel.querySelector('[data-system-resolution]').textContent =
      width && height ? `${width} × ${height} CSS px` : 'Unknown';
    panel.querySelector('[data-system-colour]').textContent =
      colorDepth ? `${colorDepth}-bit` : 'Unknown';
  }

  function updateClock() {
    const time = new Date().toTimeString().slice(0, 8);
    clock.textContent = time;
    clock.dateTime = time;
  }

  function updateNetwork() {
    if (typeof navigator.onLine === 'boolean') {
      network.textContent = navigator.onLine ? 'Online' : 'Offline';
    }
  }

  panel.querySelector('[data-system-os]').textContent = operatingSystem();
  panel.querySelector('[data-system-browser]').textContent = browserName();
  updateScreen();
  updateClock();
  updateNetwork();

  window.addEventListener('resize', updateScreen);
  window.addEventListener('online', updateNetwork);
  window.addEventListener('offline', updateNetwork);
  window.setInterval(updateClock, 1000);
}());
