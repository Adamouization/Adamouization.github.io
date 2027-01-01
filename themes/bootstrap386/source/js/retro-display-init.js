(function () {
  'use strict';

  // This runs in the head before the page can paint.
  try {
    var saved = localStorage.getItem('retro-display');
    var displays = ['dos', 'green', 'amber', 'c64', 'mac'];
    if (displays.indexOf(saved) !== -1) {
      document.documentElement.setAttribute('data-display', saved);
    }
  } catch (error) {
    // The markup already defaults to DOS when storage is unavailable.
  }
})();
