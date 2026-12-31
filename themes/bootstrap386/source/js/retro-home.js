(() => {
  const logo = document.querySelector('.retro-home-logo-button');
  const sound = document.getElementById('retro-home-otter-sound');
  sound.volume = 0.5;
  logo.addEventListener('click', () => {
    sound.play().catch(() => {});
  });
  logo.disabled = false;

  const welcome = document.querySelector('.retro-welcome');
  if (welcome) {
    const toggle = welcome.querySelector('.retro-welcome-toggle');
    toggle.addEventListener('click', () => {
      const scrolling = welcome.classList.toggle('is-scrolling');
      toggle.textContent = scrolling ? 'Pause scroll' : 'Resume scroll';
    });
    toggle.hidden = false;
    welcome.classList.add('is-scrolling');
  }

  const seasons = document.querySelectorAll('.retro-home-holiday');
  const header = logo.closest('.retro-home-logo');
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
      if (event.key === 'Escape') hideGreeting();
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

    seasons.forEach((decoration) => {
      const { homeMonth, homeDay, homeEaster } = decoration.dataset;
      if (homeEaster !== undefined) {
        decoration.hidden = month !== easter.month || day !== easter.day;
      } else {
        decoration.hidden = month !== Number(homeMonth) || (homeDay !== undefined && day !== Number(homeDay));
      }
    });
    if (activeHoliday?.hidden) hideGreeting();
    badges.forEach((badge) => {
      const age = now.getTime() - Number(badge.dataset.publishedAt);
      badge.hidden = !(age >= 0 && age < thirtyDays);
    });
  }

  refreshDates();
  window.addEventListener('pageshow', refreshDates);
})();
