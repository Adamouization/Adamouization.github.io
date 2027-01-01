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

  var AudioContext = window.AudioContext || window.webkitAudioContext;
  var soundToggle = document.getElementById("retro-sound-toggle");
  var audio, pressBuffer, releaseBuffer;
  var pressedPointer = null;

  function makeClick(context, releasing) {
    var rate = context.sampleRate;
    var buffer = context.createBuffer(1, Math.ceil(rate * 0.035), rate);
    var samples = buffer.getChannelData(0);
    // The switch springs back with a higher, lighter snap.
    var body = releasing ? 1650 : 780;
    var snap = releasing ? 4300 : 2650;
    var decay = releasing ? 360 : 195;
    for (var i = 0; i < samples.length; i++) {
      var t = i / rate;
      var phase = 2 * Math.PI * t;
      var noise = Math.random() * 2 - 1;
      samples[i] = 0.18 * noise * Math.exp(-950 * t)
        + 0.10 * Math.sin(phase * snap) * Math.exp(-510 * t)
        + (releasing ? 0.08 : 0.12) * Math.sin(phase * body) * Math.exp(-decay * t);
    }
    return buffer;
  }

  function playClick(event) {
    if (event.pointerType !== "mouse" || soundToggle.getAttribute("aria-pressed") !== "true") return;
    var releasing = event.type === "pointerup";
    if (releasing && pressedPointer !== event.pointerId) return;
    pressedPointer = releasing ? null : event.pointerId;
    try {
      if (!audio) {
        audio = new AudioContext();
        pressBuffer = makeClick(audio, false);
        releaseBuffer = makeClick(audio, true);
      }
      if (audio.state === "suspended") audio.resume().catch(function () {});
      var source = audio.createBufferSource();
      source.buffer = releasing ? releaseBuffer : pressBuffer;
      source.connect(audio.destination);
      source.start();
    } catch {
      // Audio may be unavailable even when the browser exposes Web Audio.
      document.removeEventListener("pointerdown", playClick, true);
      document.removeEventListener("pointerup", playClick, true);
      soundToggle.hidden = true;
    }
  }

  if (AudioContext && window.PointerEvent) {
    try {
      if (localStorage.getItem("retro-sound-enabled") === "false") {
        soundToggle.setAttribute("aria-pressed", "false");
      }
    } catch {
      // Use the default when storage is unavailable.
    }
    soundToggle.hidden = false;
    soundToggle.addEventListener("click", function () {
      var enabled = soundToggle.getAttribute("aria-pressed") !== "true";
      soundToggle.setAttribute("aria-pressed", String(enabled));
      try {
        localStorage.setItem("retro-sound-enabled", String(enabled));
      } catch {
        // Keep the current setting even if it cannot be saved.
      }
    });
    document.addEventListener("pointerdown", playClick, true);
    document.addEventListener("pointerup", playClick, true);
    document.addEventListener("pointercancel", function (event) {
      if (event.pointerId === pressedPointer) pressedPointer = null;
    }, true);
    window.addEventListener("blur", function () {
      pressedPointer = null;
    });
  }

  const otter = document.querySelector(".retro-otter-peek");
  if (!otter) return;

  let peekExpired = false;
  let caught = false;

  otter.addEventListener("blur", function () {
    if (peekExpired) otter.hidden = true;
  });

  otter.addEventListener("click", function (event) {
    if (!event.isTrusted || document.hidden || otter.hidden || caught || !otter.getClientRects().length) return;
    caught = true;
    window.dispatchEvent(new CustomEvent("retro:otter", { detail: { type: "catch" } }));
  });

  // One short peek per visit. If the timer expires in a hidden tab, save the peek for its return.
  function showPeek() {
    if (document.hidden) {
      document.addEventListener("visibilitychange", showPeek, { once: true });
      return;
    }
    otter.hidden = false;
    window.dispatchEvent(new CustomEvent("retro:otter", { detail: { type: "peek" } }));
    window.setTimeout(function () {
      peekExpired = true;
      // Keep a focused button available until its visitor moves on.
      if (document.activeElement !== otter) otter.hidden = true;
    }, 5000);
  }
  window.setTimeout(showPeek, 18000 + Math.random() * 20000);
})();
