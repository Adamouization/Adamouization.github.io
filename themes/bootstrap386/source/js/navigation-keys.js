(function () {
  'use strict';

  const nav = document.getElementById('main-nav');
  const menu = document.getElementById('main-nav-menu');
  const toggle = nav.querySelector('.navbar-toggle');
  const help = nav.querySelector('.nav-key-help');
  const links = new Map();

  window.jQuery(menu)
    .on('shown.bs.collapse', function () {
      toggle.setAttribute('aria-expanded', 'true');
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
  help.hidden = links.size === 0;

  document.addEventListener('keydown', function (event) {
    const target = event.target;
    if (event.defaultPrevented || !event.cancelable || event.repeat || event.isComposing ||
        !(target instanceof Element) ||
        target.isContentEditable ||
        target.closest('input, textarea, select, [role="textbox"], [role="combobox"], [role="dialog"], dialog')) {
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
      if (event.key === 'Escape' && help.open) {
        event.preventDefault();
        help.open = false;
        help.querySelector('summary').focus();
        return;
      }
    }

    const link = match && links.get(match[1]);
    if (link) {
      event.preventDefault();
      link.click();
    }
  });
})();
