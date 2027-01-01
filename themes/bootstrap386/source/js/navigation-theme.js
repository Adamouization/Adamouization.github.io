(function () {
  'use strict';

  const root = document.documentElement;
  const control = document.querySelector('#main-nav .nav-theme');
  const toggle = control.querySelector('#nav-theme-toggle');
  const menu = control.querySelector('#nav-theme-menu');
  const options = Array.from(menu.querySelectorAll('[role="menuitemradio"]:not([hidden])'));
  const otterOption = menu.querySelector('[data-mode="otter"]');

  function revealOtter() {
    if (!otterOption.hidden) return;
    otterOption.hidden = false;
    options.push(otterOption);
  }

  function showSelection() {
    const selected = options.find(option => option.dataset.mode === root.dataset.display) || options[0];
    options.forEach(option => option.setAttribute('aria-checked', String(option === selected)));
    return selected;
  }

  function openMenu(option) {
    const selected = showSelection();
    menu.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    const next = option || selected;
    const navbar = control.closest('.navbar-collapse');
    if (getComputedStyle(navbar).overflowY === 'auto' && navbar.clientHeight >= control.offsetHeight) {
      // Keep the Theme label visible alongside the options in the scrolling mobile navbar.
      next.focus({ preventScroll: true });
      control.scrollIntoView({ block: 'nearest' });
    } else {
      next.focus();
    }
  }

  function closeMenu(restoreFocus) {
    if (menu.hidden) return;
    toggle.setAttribute('aria-expanded', 'false');
    menu.hidden = true;
    if (restoreFocus) toggle.focus();
  }

  toggle.addEventListener('click', function () {
    if (menu.hidden) openMenu();
    else closeMenu(true);
  });

  function selectDisplay(mode) {
    if (!options.some(option => option.dataset.mode === mode)) return false;
    root.dataset.display = mode;
    try {
      localStorage.setItem('retro-display', mode);
    } catch (_) {
      // Keep the current page usable when storage is unavailable.
    }
    showSelection();
    window.dispatchEvent(new CustomEvent('retro:display-selected', { detail: mode }));
    return true;
  }

  window.retroDisplay = {
    select: selectDisplay,
    modes: () => Array.from(menu.querySelectorAll('[data-mode]'), option => ({
      id: option.dataset.mode, name: option.textContent.trim(), locked: option.hidden
    }))
  };

  menu.addEventListener('click', function (event) {
    const option = event.target.closest('[role="menuitemradio"]');
    if (!option || !selectDisplay(option.dataset.mode)) return;
    closeMenu(true);
  });

  control.addEventListener('keydown', function (event) {
    if (event.key === 'Tab' && !menu.hidden) {
      // Let the browser move focus before hiding the currently focused item.
      requestAnimationFrame(() => closeMenu(false));
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
    if (event.target === toggle) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        openMenu(event.key === 'ArrowDown' ? options[0] : options[options.length - 1]);
      }
      return;
    }

    const index = options.indexOf(event.target);
    let next;
    switch (event.key) {
      case 'ArrowDown': next = options[(index + 1) % options.length]; break;
      case 'ArrowUp': next = options[(index + options.length - 1) % options.length]; break;
      case 'Home': next = options[0]; break;
      case 'End': next = options[options.length - 1]; break;
      default: return;
    }
    event.preventDefault();
    next.focus();
  });

  function dismissOnEscape(event) {
    if (event.key !== 'Escape' || menu.hidden || !menu.getClientRects().length || event.defaultPrevented || !event.cancelable ||
        event.repeat || event.isComposing || event.keyCode === 229 || event.altKey ||
        event.ctrlKey || event.metaKey || event.shiftKey || document.querySelector('dialog[open]')) return;

    event.preventDefault();
    // Bootstrap also delegates Escape on [role="menu"] at document level.
    event.stopPropagation();
    closeMenu(control.contains(event.target));
  }

  control.addEventListener('keydown', dismissOnEscape);
  document.addEventListener('keydown', dismissOnEscape);

  control.addEventListener('focusout', function (event) {
    if (event.relatedTarget && !menu.contains(event.relatedTarget) && event.relatedTarget !== toggle) {
      closeMenu(false);
    }
  });

  document.addEventListener('click', function (event) {
    if (!control.contains(event.target)) closeMenu(menu.contains(document.activeElement));
  });

  window.jQuery('#main-nav-menu').on('hide.bs.collapse', function () {
    closeMenu(false);
  });

  window.addEventListener('retro:otter-unlocked', revealOtter);
  if (root.hasAttribute('data-otter-unlocked')) revealOtter();
  showSelection();
  control.hidden = false;
})();
