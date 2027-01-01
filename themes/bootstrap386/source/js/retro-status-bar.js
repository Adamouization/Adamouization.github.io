(function () {
  'use strict';

  const root = document.documentElement;
  const clock = document.getElementById('retro-status-clock');
  const network = document.getElementById('retro-status-network');
  const display = document.getElementById('retro-status-display');
  const destination = document.getElementById('retro-status-destination');
  const loadingStatus = document.getElementById('retro-page-loading-status');
  const loading = document.getElementById('retro-status-loading');
  const timeFormat = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  });
  let clockTimer;
  let hoveredLink;
  let focusedLink;

  function tick() {
    clearTimeout(clockTimer);
    const now = new Date();
    clock.textContent = timeFormat.format(now);
    clock.dateTime = now.toTimeString().slice(0, 8);
    if (!document.hidden) clockTimer = setTimeout(tick, 1000 - now.getMilliseconds());
  }

  function showNetwork() {
    network.textContent = navigator.onLine ? 'Online' : 'Offline';
  }

  function showDisplay() {
    const option = Array.from(document.querySelectorAll('#nav-theme-menu [data-mode]'))
      .find(item => item.dataset.mode === root.dataset.display);
    if (option) display.textContent = option.textContent.trim();
  }

  function getLink(element) {
    return element instanceof Element ? element.closest('a[href]:not([href=""])') : null;
  }

  function linkDestination(link) {
    if (!link) return '';
    let url;
    try {
      url = new URL(link.getAttribute('href'), document.baseURI);
    } catch (_) {
      return '';
    }
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return url.origin === location.origin ? url.pathname + url.search + url.hash : url.href;
    }
    return ['mailto:', 'tel:'].includes(url.protocol) ? url.href : '';
  }

  function showDestination() {
    const link = focusedLink?.matches(':focus-visible') ? focusedLink : hoveredLink || focusedLink;
    destination.textContent = linkDestination(link);
  }

  function showLoading() {
    // The existing loader owns navigation detection and screen reader announcements.
    loading.textContent = loadingStatus.textContent;
  }

  function trackPointer(event, link) {
    if (event.pointerType === 'touch' || link === hoveredLink) return;
    hoveredLink = link;
    showDestination();
  }

  document.addEventListener('pointerover', event => trackPointer(event, getLink(event.target)));
  document.addEventListener('pointerout', event => trackPointer(event, getLink(event.relatedTarget)));
  document.addEventListener('focusin', event => {
    focusedLink = getLink(event.target);
    showDestination();
  });
  document.addEventListener('focusout', event => {
    focusedLink = getLink(event.relatedTarget);
    showDestination();
  });
  window.addEventListener('pageshow', () => {
    hoveredLink = null;
    focusedLink = getLink(document.activeElement);
    showDestination();
    showNetwork();
    tick();
  });

  document.addEventListener('visibilitychange', tick);
  window.addEventListener('online', showNetwork);
  window.addEventListener('offline', showNetwork);
  new MutationObserver(showDisplay).observe(root, { attributeFilter: ['data-display'] });
  new MutationObserver(showLoading).observe(loadingStatus, { childList: true });

  showDisplay();
  showLoading();
  showNetwork();
  tick();
})();
