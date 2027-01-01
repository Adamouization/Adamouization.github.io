(() => {
  const triggers = 'a[href], button, input:not([type="hidden"]), select, textarea';
  const ownedElsewhere = [
    '.retro-home-holiday', '.fancybox', '.fancybox-wrap', '[role="tooltip"]',
    '[data-toggle="tooltip"]', '[data-toggle="popover"]',
    '[data-bs-toggle="tooltip"]', '[data-bs-toggle="popover"]', '[data-original-title]',
  ].join(', ');

  let active;
  let hovered;
  let focused;
  let touchInput = false;
  let nextId = 0;

  function normalize(text) {
    return text.trim().replace(/\s+/g, ' ');
  }

  function placeTooltip() {
    if (!active) return;

    const { trigger, tooltip } = active;
    const rect = trigger.getBoundingClientRect();
    const viewport = window.visualViewport;
    const left = (viewport?.offsetLeft ?? 0) + 4;
    const top = (viewport?.offsetTop ?? 0) + 4;
    const right = left + (viewport?.width ?? document.documentElement.clientWidth) - 8;
    const bottom = top + (viewport?.height ?? document.documentElement.clientHeight) - 8;

    if (!trigger.getClientRects().length ||
        rect.right <= left || rect.left >= right || rect.bottom <= top || rect.top >= bottom) {
      tooltip.hidden = true;
      return;
    }

    tooltip.hidden = false;
    tooltip.style.maxWidth = `min(36ch, ${right - left}px)`;
    tooltip.style.maxHeight = '';
    const spaceBelow = Math.max(0, bottom - rect.bottom);
    const spaceAbove = Math.max(0, rect.top - top);
    const showBelow = tooltip.offsetHeight <= spaceBelow || spaceBelow >= spaceAbove;
    const availableHeight = showBelow ? spaceBelow : spaceAbove;
    if (availableHeight < 24) {
      tooltip.hidden = true;
      return;
    }

    tooltip.style.maxHeight = `${availableHeight}px`;
    const centered = rect.left + (rect.width - tooltip.offsetWidth) / 2;
    tooltip.style.left = `${Math.max(left, Math.min(centered, right - tooltip.offsetWidth))}px`;
    tooltip.style.top = `${showBelow ? rect.bottom : rect.top - tooltip.offsetHeight}px`;
  }

  function updateTooltip() {
    const next = hovered || focused;
    if (active === next) return;

    if (active) active.tooltip.hidden = true;
    active = next;
    placeTooltip();
  }

  function dismiss() {
    hovered = undefined;
    focused = undefined;
    updateTooltip();
  }

  document.querySelectorAll(triggers).forEach((trigger) => {
    if (trigger.closest(ownedElsewhere)) return;

    const image = trigger.querySelector(':scope > img:only-child');
    const source = !trigger.hasAttribute('title') && trigger.matches('a') ? image : trigger;
    const title = source?.getAttribute('title')?.trim();
    if (!title || source.closest(ownedElsewhere)) return;

    const labelIds = trigger.getAttribute('aria-labelledby')?.trim().split(/\s+/) || [];
    const labelledBy = labelIds.map((id) => document.getElementById(id)?.textContent.trim()).filter(Boolean);
    const labels = Array.from(trigger.labels || [], (label) => label.textContent.trim()).filter(Boolean);
    const contentLabel = trigger.matches('a, button') && (trigger.textContent.trim() || image?.alt.trim());
    const label = labelledBy.join(' ') || trigger.getAttribute('aria-label')?.trim() ||
      labels.join(' ') || contentLabel ||
      (trigger.matches('input:is([type="button"], [type="submit"], [type="reset"])') && trigger.value.trim());
    // Keep native title semantics when it may be the control's only accessible name.
    if (!label) return;

    const descriptionIds = trigger.getAttribute('aria-describedby')?.trim().split(/\s+/).filter(Boolean) || [];
    const descriptions = descriptionIds.map((id) => document.getElementById(id)).filter(Boolean);
    if (descriptions.some((description) => description.matches('[role="tooltip"], .tooltip'))) return;

    const tooltip = document.createElement('span');
    do {
      tooltip.id = `retro-tooltip-${++nextId}`;
    } while (document.getElementById(tooltip.id));
    tooltip.className = 'retro-tooltip';
    tooltip.setAttribute('role', 'tooltip');
    tooltip.textContent = title;
    tooltip.hidden = true;
    document.body.append(tooltip);
    source.setAttribute('title', '');

    // Keep existing descriptions and avoid repeating a control's accessible name.
    if ([label, ...descriptions.map((description) => description.textContent)]
      .some((text) => normalize(text) === normalize(title))) {
      tooltip.setAttribute('aria-hidden', 'true');
    } else {
      trigger.setAttribute('aria-describedby', [...descriptionIds, tooltip.id].join(' '));
    }

    const entry = { trigger, tooltip };
    trigger.addEventListener('focus', () => {
      if (!touchInput && trigger.matches(':focus-visible')) {
        hovered = undefined;
        focused = entry;
        updateTooltip();
      }
    });
    trigger.addEventListener('blur', () => {
      if (focused === entry) {
        focused = undefined;
        updateTooltip();
      }
    });

    function enter(event) {
      if (event.pointerType === 'mouse') {
        hovered = entry;
        updateTooltip();
      }
    }

    function leave(event) {
      if (event.pointerType === 'mouse' && hovered === entry &&
          !trigger.contains(event.relatedTarget) && !tooltip.contains(event.relatedTarget)) {
        hovered = undefined;
        updateTooltip();
      }
    }

    trigger.addEventListener('pointerenter', enter);
    trigger.addEventListener('pointerleave', leave);
    tooltip.addEventListener('pointerenter', enter);
    tooltip.addEventListener('pointerleave', leave);
  });

  document.addEventListener('pointerdown', (event) => {
    touchInput = event.pointerType === 'touch';
    if (touchInput) dismiss();
  }, true);
  document.addEventListener('keydown', (event) => {
    touchInput = false;
    if (event.key !== 'Escape' || !active || event.defaultPrevented || !event.cancelable ||
        event.repeat || event.isComposing || event.keyCode === 229 || event.altKey ||
        event.ctrlKey || event.metaKey || event.shiftKey || document.querySelector('dialog[open]')) return;

    if (!active.tooltip.hidden) event.preventDefault();
    dismiss();
  });
  window.addEventListener('resize', placeTooltip);
  window.addEventListener('scroll', (event) => {
    if (event.target !== active?.tooltip) placeTooltip();
  }, true);
  window.visualViewport?.addEventListener('resize', placeTooltip);
  window.visualViewport?.addEventListener('scroll', placeTooltip);
  window.addEventListener('pagehide', dismiss);
})();
