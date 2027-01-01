(function () {
  'use strict';

  const indicator = document.getElementById('retro-page-loading');
  const status = document.getElementById('retro-page-loading-status');
  const revealDelay = 200;
  // Some cancellations (e.g. a browser-handled download) have no page event.
  const maxWait = 10000;
  let revealTimer;
  let resetTimer;
  let trigger;
  let abortSignal;

  function stopLoading() {
    window.clearTimeout(revealTimer);
    window.clearTimeout(resetTimer);
    abortSignal?.removeEventListener('abort', stopLoading);
    abortSignal = undefined;
    trigger = undefined;
    indicator.hidden = true;
    status.textContent = '';
  }

  function startLoading(event, signal) {
    stopLoading();
    if (signal?.aborted) return;

    trigger = event;
    abortSignal = signal;
    abortSignal?.addEventListener('abort', stopLoading, { once: true });

    revealTimer = window.setTimeout(function () {
      // A handler further along the event path may have canceled navigation.
      if (trigger?.defaultPrevented) {
        stopLoading();
        return;
      }
      indicator.hidden = false;
      status.textContent = 'Loading page\u2026';
    }, revealDelay);
    resetTimer = window.setTimeout(stopLoading, maxWait);
  }

  function isInternal(url) {
    return (url.protocol === 'http:' || url.protocol === 'https:') &&
      url.origin === window.location.origin;
  }

  if (document.readyState !== 'complete') {
    startLoading();
    window.addEventListener('load', function () {
      if (!trigger) stopLoading();
    }, { once: true });
  }

  window.addEventListener('pagehide', stopLoading);
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) stopLoading();
  });
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape' || event.defaultPrevented || !event.cancelable ||
        event.repeat || event.isComposing || event.keyCode === 229 || event.altKey ||
        event.ctrlKey || event.metaKey || event.shiftKey || document.querySelector('dialog[open]')) return;

    if (!indicator.hidden) event.preventDefault();
    stopLoading();
  });

  if (window.navigation) {
    window.navigation.addEventListener('navigate', function (event) {
      if (event.defaultPrevented || event.hashChange || event.destination.sameDocument ||
          event.downloadRequest != null || !isInternal(new URL(event.destination.url))) {
        return;
      }

      startLoading(event, event.signal);
    });
  } else {
    // Older browsers can observe same-tab links without taking over navigation.
    document.addEventListener('click', function (event) {
      if (event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
          !(event.target instanceof Element)) {
        return;
      }

      const link = event.target.closest('a[href]');
      if (!link || link.hasAttribute('download')) return;

      const target = link.getAttribute('target') ?? document.querySelector('base[target]')?.target;
      if (target && target.toLowerCase() !== '_self') return;

      const url = new URL(link.href);
      const isFragment = url.href.includes('#') &&
        url.href.split('#')[0] === window.location.href.split('#')[0];
      if (isInternal(url) && !isFragment) startLoading(event);
    });
  }
})();
