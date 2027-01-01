(() => {
  const logo = document.querySelector('.retro-home-logo-button');
  const header = logo.closest('.retro-home-logo');
  const art = logo.querySelector('.retro-cycling-art');
  const sound = document.getElementById('retro-home-otter-sound');
  const canHoverAnimate = window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
  const idleDelay = 60_000;
  const secretWindow = 3_000;
  let idleRemaining = idleDelay;
  let idleDeadline;
  let idleTimer;
  let wakeTimer;
  let dateTimer;
  let activationTimes = [];
  let lastSound = -Infinity;
  let inView = false;
  let sleepObserved = false;
  let outfitsWorn = '';
  let observedOutfits = '';

  function emitOtter(type) {
    window.dispatchEvent(new CustomEvent('retro:otter', { detail: { type } }));
  }

  function observeOtter() {
    if (document.hidden || !inView) return;
    if (header.classList.contains('is-asleep') && !sleepObserved) {
      sleepObserved = true;
      emitOtter('sleep');
    }
    if (outfitsWorn && outfitsWorn !== observedOutfits) {
      observedOutfits = outfitsWorn;
      emitOtter('festive');
    }
  }

  function checkIdle() {
    idleTimer = undefined;
    if (document.hidden) return;

    const remaining = idleDeadline - performance.now();
    if (remaining > 0) {
      idleTimer = window.setTimeout(checkIdle, remaining);
      return;
    }
    header.classList.add('is-asleep');
    sleepObserved = false;
    observeOtter();
  }

  function activity() {
    if (document.hidden) return;

    idleDeadline = performance.now() + idleDelay;
    if (header.classList.contains('is-asleep')) {
      header.classList.remove('is-asleep');
      header.classList.add('is-startled');
      wakeTimer = window.setTimeout(() => header.classList.remove('is-startled'), 480);
    }
    if (idleTimer === undefined) idleTimer = window.setTimeout(checkIdle, idleDelay);
  }

  sound.volume = 0.5;
  logo.addEventListener('keydown', (event) => {
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
  });
  logo.addEventListener('click', (event) => {
    if (document.hidden) return;
    activity();
    // Keyboard, touch and reduced-motion visitors can spot the cyclist without its hover animation.
    if (event.detail === 0 || event.pointerType === 'touch' || !canHoverAnimate.matches) emitOtter('cycle');
    const now = performance.now();
    if (now - lastSound >= secretWindow && (sound.paused || sound.ended)) {
      lastSound = now;
      sound.play().catch(() => {});
    }

    activationTimes = activationTimes.filter((time) => now - time <= secretWindow);
    activationTimes.push(now);
    if (activationTimes.length === 5) {
      activationTimes = [];
      emitOtter('secret');
    }
  });
  art.addEventListener('animationstart', (event) => {
    if (event.animationName === 'retro-cycling-bob' && !document.hidden) emitOtter('cycle');
  });
  logo.disabled = false;

  ['pointermove', 'pointerdown', 'keydown', 'scroll', 'wheel'].forEach((type) => {
    window.addEventListener(type, activity, { passive: true, capture: true });
  });
  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= 0.5;
    observeOtter();
  }, { threshold: 0.5 }).observe(logo);

  const welcome = document.querySelector('.retro-welcome');
  if (welcome) {
    const toggle = welcome.querySelector('.retro-welcome-toggle');
    toggle.addEventListener('click', () => {
      const scrolling = welcome.classList.toggle('is-scrolling');
      toggle.querySelector('span').textContent = scrolling ? 'Pause scroll' : 'Resume scroll';
      toggle.querySelector('i').className = scrolling ? 'fa fa-pause' : 'fa fa-play';
    });
    toggle.hidden = false;
    welcome.classList.add('is-scrolling');
  }

  const seasons = document.querySelectorAll('.retro-home-holiday');
  const outfits = art.querySelectorAll('[data-outfit]');
  const badges = document.querySelectorAll('.retro-new-badge[data-published-at]');
  const thirtyDays = 30 * 24 * 60 * 60 * 1000;
  let activeHoliday;

  function hideGreeting() {
    if (activeHoliday) {
      activeHoliday.querySelector('[role="tooltip"]').hidden = true;
      activeHoliday = undefined;
    }
  }

  function positionGreeting() {
    if (!activeHoliday) return;

    const button = activeHoliday.querySelector('button').getBoundingClientRect();
    const tooltip = activeHoliday.querySelector('[role="tooltip"]');
    const bounds = header.getBoundingClientRect();
    const width = tooltip.offsetWidth;
    const centered = button.left + (button.width - width) / 2 - bounds.left;

    tooltip.style.left = `${Math.max(2, Math.min(centered, header.clientWidth - width - 2))}px`;
    tooltip.style.top = `${button.bottom - bounds.top}px`;
  }

  function showGreeting(holiday) {
    if (activeHoliday === holiday) return;

    hideGreeting();
    activeHoliday = holiday;
    holiday.querySelector('[role="tooltip"]').hidden = false;
    positionGreeting();
  }

  seasons.forEach((holiday) => {
    const button = holiday.querySelector('button');
    holiday.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') showGreeting(holiday);
    });
    holiday.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse' && activeHoliday === holiday && !button.matches(':focus-visible')) {
        hideGreeting();
      }
    });
    button.addEventListener('focus', () => {
      if (button.matches(':focus-visible')) showGreeting(holiday);
    });
    button.addEventListener('blur', () => {
      if (activeHoliday === holiday) hideGreeting();
    });
    button.addEventListener('click', () => {
      if (activeHoliday === holiday) hideGreeting();
      else showGreeting(holiday);
    });
  });

  if (seasons.length) {
    window.addEventListener('resize', positionGreeting);
    document.addEventListener('pointerdown', (event) => {
      if (activeHoliday && !activeHoliday.contains(event.target)) hideGreeting();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !activeHoliday || event.defaultPrevented || !event.cancelable ||
          event.repeat || event.isComposing || event.keyCode === 229 || event.altKey ||
          event.ctrlKey || event.metaKey || event.shiftKey || document.querySelector('dialog[open]')) return;

      event.preventDefault();
      hideGreeting();
    });
  }

  // Meeus/Jones/Butcher algorithm for Western Gregorian Easter.
  function gregorianEaster(year) {
    const goldenYear = year % 19;
    const century = Math.floor(year / 100);
    const yearOfCentury = year % 100;
    const leapCenturies = Math.floor(century / 4);
    const moonCorrection = Math.floor((century - Math.floor((century + 8) / 25) + 1) / 3);
    const paschalMoon = (19 * goldenYear + century - leapCenturies - moonCorrection + 15) % 30;
    const sundayOffset = (32 + 2 * (century % 4) + 2 * Math.floor(yearOfCentury / 4)
      - paschalMoon - (yearOfCentury % 4)) % 7;
    const lateMoonCorrection = Math.floor((goldenYear + 11 * paschalMoon + 22 * sundayOffset) / 451);
    const dateIndex = paschalMoon + sundayOffset - 7 * lateMoonCorrection + 114;
    return { month: Math.floor(dateIndex / 31), day: dateIndex % 31 + 1 };
  }

  function refreshDates() {
    const now = new Date();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const easter = gregorianEaster(now.getFullYear());

    const worn = new Set();
    seasons.forEach((decoration) => {
      const { homeMonth, homeDay, homeEaster } = decoration.dataset;
      if (homeEaster !== undefined) {
        decoration.hidden = month !== easter.month || day !== easter.day;
      } else {
        decoration.hidden = month !== Number(homeMonth) || (homeDay !== undefined && day !== Number(homeDay));
      }
      if (!decoration.hidden) worn.add(decoration.dataset.otterOutfit);
    });
    outfits.forEach((outfit) => outfit.classList.toggle('is-worn', worn.has(outfit.dataset.outfit)));
    outfitsWorn = [...worn].join(' ');
    if (!outfitsWorn) observedOutfits = '';
    observeOtter();

    if (activeHoliday?.hidden) hideGreeting();
    badges.forEach((badge) => {
      const age = now.getTime() - Number(badge.dataset.publishedAt);
      badge.hidden = !(age >= 0 && age < thirtyDays);
    });

    window.clearTimeout(dateTimer);
    if (!document.hidden) {
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      dateTimer = window.setTimeout(refreshDates, midnight - now);
    }
  }

  function syncVisibility() {
    header.classList.toggle('is-suspended', document.hidden);
    if (document.hidden) {
      if (idleTimer !== undefined) idleRemaining = Math.max(0, idleDeadline - performance.now());
      window.clearTimeout(idleTimer);
      window.clearTimeout(wakeTimer);
      window.clearTimeout(dateTimer);
      idleTimer = undefined;
      activationTimes = [];
      header.classList.remove('is-startled');
      return;
    }

    if (!header.classList.contains('is-asleep') && idleTimer === undefined) {
      idleDeadline = performance.now() + idleRemaining;
      idleTimer = window.setTimeout(checkIdle, idleRemaining);
    }
    refreshDates();
  }

  syncVisibility();
  document.addEventListener('visibilitychange', syncVisibility);
  window.addEventListener('pageshow', refreshDates);
})();
