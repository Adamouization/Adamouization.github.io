(() => {
  const modem = document.querySelector('#sidebar-internet-connection .internet-connection');
  if (!modem) return;

  const status = modem.querySelector('[data-modem-status]');
  const elapsed = modem.querySelector('[data-modem-elapsed]');
  const storageKey = 'retro-modem-session-start';
  const now = Date.now();
  let startedAt = now;

  try {
    const savedStart = Number(window.sessionStorage.getItem(storageKey));
    if (Number.isFinite(savedStart) && savedStart > 0 && savedStart <= now) {
      startedAt = savedStart;
    } else {
      window.sessionStorage.setItem(storageKey, String(startedAt));
    }
  } catch {
    modem.querySelector('[data-modem-session]').textContent = 'Page session';
  }

  function updateStatus() {
    const online = navigator.onLine;
    const label = online === true ? 'Online' : online === false ? 'Offline' : 'Unknown';
    if (status.textContent !== label) status.textContent = label;
    modem.toggleAttribute('data-online', online === true);
  }

  function updateElapsed() {
    const seconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds / 60) % 60;
    elapsed.textContent = [hours, minutes, seconds % 60]
      .map(value => String(value).padStart(2, '0'))
      .join(':');
  }

  function update() {
    updateStatus();
    updateElapsed();
  }

  update();
  window.addEventListener('online', updateStatus);
  window.addEventListener('offline', updateStatus);
  window.addEventListener('pageshow', update);
  window.setInterval(updateElapsed, 1000);
})();
