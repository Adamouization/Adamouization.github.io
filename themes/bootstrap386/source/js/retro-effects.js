(function () {
  "use strict";

  var crtToggle = document.getElementById("retro-crt-toggle");
  var storageKey = "retro-crt-enabled";
  var crtEnabled = false;

  try {
    crtEnabled = localStorage.getItem(storageKey) === "true";
  } catch {
    // The toggle still works for the current page when storage is unavailable.
  }

  function updateCrt() {
    document.documentElement.classList.toggle("retro-crt-enabled", crtEnabled);
    crtToggle.setAttribute("aria-pressed", String(crtEnabled));
  }

  updateCrt();
  crtToggle.hidden = false;
  crtToggle.addEventListener("click", function () {
    crtEnabled = !crtEnabled;
    updateCrt();
    try {
      localStorage.setItem(storageKey, String(crtEnabled));
    } catch {
      // Keep the current setting even if it cannot be saved.
    }
  });

  var otter = document.querySelector(".retro-otter-peek");
  if (!otter) return;

  var peekAllowed = window.matchMedia("screen and (min-width: 1280px) and (prefers-reduced-motion: no-preference)");
  if (!peekAllowed.matches) return;

  // One short peek per eligible visit, with a little variation in when it starts.
  window.setTimeout(function () {
    if (!document.hidden && peekAllowed.matches) {
      otter.hidden = false;
      window.setTimeout(function () {
        otter.hidden = true;
      }, 2800);
    }
  }, 18000 + Math.random() * 20000);
})();
