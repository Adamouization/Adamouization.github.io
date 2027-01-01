(function () {
  'use strict';

  var root = document.documentElement;

  // Remember unlocks that arrive before the deferred Theme menu initializes.
  function unlockOtter() {
    root.setAttribute('data-otter-unlocked', 'true');
  }

  window.addEventListener('retro:otter-unlocked', unlockOtter);

  // This runs in the head before the page can paint.
  try {
    if (localStorage.getItem('retro-otter-unlocked') === '1') {
      unlockOtter();
    }
    var saved = localStorage.getItem('retro-display');
    var displays = ['dos', 'green', 'amber', 'c64', 'mac', 'absurd-city'];
    if (displays.indexOf(saved) !== -1 || (saved === 'otter' && root.hasAttribute('data-otter-unlocked'))) {
      root.setAttribute('data-display', saved);
    }
  } catch (error) {
    // The markup already defaults to DOS when storage is unavailable.
  }
})();
