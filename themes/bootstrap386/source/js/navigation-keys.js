(function () {
  'use strict';

  const nav = document.getElementById('main-nav');
  const menu = document.getElementById('main-nav-menu');
  const toggle = nav.querySelector('.navbar-toggle');
  const help = nav.querySelector('.nav-key-help');
  const home = nav.querySelector('.nav-home a');
  const homeURL = new URL(home.href);
  const mobileMenu = window.jQuery(menu);
  const searchResults = document.getElementById('local-search-result');
  const searchInput = document.getElementById('local-search-input');
  const notFoundHint = document.getElementById('retro-not-found-key');
  const links = new Map();
  const editing = 'input, textarea, select, [role="textbox"], [role="combobox"]';
  let closeWhenShown = false;

  mobileMenu
    .on('shown.bs.collapse', function () {
      toggle.setAttribute('aria-expanded', 'true');
      if (closeWhenShown) {
        closeWhenShown = false;
        toggle.click();
      }
    })
    .on('hidden.bs.collapse', function () {
      toggle.setAttribute('aria-expanded', 'false');
      help.open = false;
    });

  menu.querySelectorAll('a[data-nav-key]').forEach(function (link) {
    const number = link.dataset.navKey;
    links.set(number, link);
    link.setAttribute('aria-keyshortcuts', 'F' + number + ' Control+Shift+' + number);
  });
  help.hidden = false;
  home.setAttribute('aria-keyshortcuts', 'Escape');
  if (notFoundHint) {
    notFoundHint.hidden = false;
    document.getElementById('retro-not-found-home').setAttribute('aria-keyshortcuts', 'Escape');
  }

  // Let widgets consume Escape before navigation. Native dialogs cancel after keydown.
  window.addEventListener('keydown', function (event) {
    const target = event.target;
    if (event.key !== 'Escape' || event.defaultPrevented || !event.cancelable ||
        event.repeat || event.isComposing || event.keyCode === 229 || event.altKey ||
        event.ctrlKey || event.metaKey || event.shiftKey || !(target instanceof Element)) return;

    if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]:not([hidden]), .fancybox-wrap, #fancybox-loading')) return;

    if (searchResults?.querySelector('li') && searchResults.getClientRects().length) {
      event.preventDefault();
      if (searchResults.contains(target)) searchInput.focus();
      searchResults.replaceChildren();
      return;
    }

    if (target.isContentEditable || target.closest(editing)) return;

    if (help.open && help.getClientRects().length) {
      event.preventDefault();
      help.open = false;
      if (help.contains(target)) help.querySelector('summary').focus();
      return;
    }

    if (toggle.getClientRects().length && menu.matches('.in, .collapsing')) {
      event.preventDefault();
      if (menu.contains(target)) toggle.focus();
      if (menu.classList.contains('in')) {
        toggle.click();
      } else if (!toggle.classList.contains('collapsed')) {
        closeWhenShown = true;
      }
      return;
    }

    const path = window.location.pathname;
    if (path === homeURL.pathname || path === homeURL.pathname + 'index.html') return;

    event.preventDefault();
    home.click();
  });

  document.addEventListener('keydown', function (event) {
    const target = event.target;
    if (event.defaultPrevented || !event.cancelable || event.repeat || event.isComposing ||
        !(target instanceof Element) ||
        target.isContentEditable ||
        target.closest(editing + ', [role="dialog"], dialog')) {
      return;
    }

    if (event.altKey || event.metaKey) {
      return;
    }

    let match;
    if (event.ctrlKey && event.shiftKey) {
      // Shift changes event.key on many layouts; match the physical top-row key.
      match = /^Digit([1-9])$/.exec(event.code);
    } else if (!event.ctrlKey && !event.shiftKey && nav.contains(target)) {
      match = /^F([1-9])$/.exec(event.key);
    }

    const link = match && links.get(match[1]);
    if (link) {
      event.preventDefault();
      link.click();
    }
  });
})();
