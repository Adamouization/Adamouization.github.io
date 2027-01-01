(function () {
  "use strict";

  const storageKey = "retro-otter-achievements";
  const secretKey = "retro-otter-unlocked";
  const standardDisplays = ["dos", "green", "amber", "c64", "mac"];
  const postTarget = 5;
  const secretReward = "Otter Edition is now available in the Theme menu.";
  const badges = [
    ["peek", "Otter Spotter"],
    ["sleep", "Sleeping Beauty"],
    ["cycle", "Tour de Otter"],
    ["secret", "Secret Society"],
    ["read", "Bookworm"],
    ["display", "Chameleon"],
    ["festive", "Festive Friend"],
    ["archive", "Disk Diver"],
    ["lost-found", "Lost & Found"],
    ["catch", "Catch the Otter"],
    ["legend", "Otter Legend"]
  ];
  const oneStepBadges = ["peek", "sleep", "cycle", "secret", "festive", "archive", "lost-found", "catch"];
  const earned = new Set();
  const posts = new Set();
  const displays = new Set();
  const notices = [];
  let ui;
  let noticeTimer;

  function postPath(value) {
    if (typeof value !== "string" || !value.startsWith("/")) return;
    try {
      const url = new URL(value, window.location.origin);
      if (url.origin !== window.location.origin) return;
      return url.pathname.replace(/\/index\.html$/, "/").replace(/\/+$/, "") || undefined;
    } catch {
      // Ignore invalid paths.
    }
  }

  function restore() {
    try {
      if (localStorage.getItem(secretKey) === "1") earned.add("secret");
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (!saved || typeof saved !== "object") return;
      if (Array.isArray(saved.earned)) {
        for (const [id] of badges) {
          if (saved.earned.includes(id)) earned.add(id);
        }
      }
      if (Array.isArray(saved.posts)) {
        for (const value of saved.posts) {
          if (posts.size >= postTarget) break;
          const path = postPath(value);
          if (path) posts.add(path);
        }
      }
      if (Array.isArray(saved.displays)) {
        for (const display of standardDisplays) {
          if (saved.displays.includes(display)) displays.add(display);
        }
      }
    } catch {
      // Keep the in-memory progress if storage is blocked or its data is invalid.
    }
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        earned: Array.from(earned),
        posts: Array.from(posts),
        displays: Array.from(displays)
      }));
    } catch {
      // The current page can still award and display achievements.
    }
  }

  function unlockOtterEdition() {
    try {
      localStorage.setItem(secretKey, "1");
    } catch {
      // The theme can still be revealed on this page via the event.
    }
    window.dispatchEvent(new Event("retro:otter-unlocked"));
  }

  function record(type, value) {
    restore();
    let changed = false;
    const awards = [];

    function award(id) {
      if (earned.has(id)) return;
      earned.add(id);
      awards.push(id);
    }

    if (type === "read" && posts.size < postTarget && !posts.has(value)) {
      posts.add(value);
      changed = true;
    }
    if (type === "display" && !displays.has(value)) {
      displays.add(value);
      changed = true;
    }
    if (oneStepBadges.includes(type)) award(type);
    if (posts.size === postTarget) award("read");
    if (displays.size === standardDisplays.length) award("display");
    if (badges.slice(0, -1).every(([id]) => earned.has(id))) award("legend");

    if (changed || awards.length) save();
    if (awards.includes("secret")) unlockOtterEdition();
    notices.push(...awards);
    updateUi();
  }

  window.addEventListener("retro:otter", function (event) {
    const { type, path } = event.detail || {};
    if (oneStepBadges.includes(type)) record(type);
    if (type === "read") {
      const canonicalPath = postPath(path);
      if (canonicalPath) record(type, canonicalPath);
    }
  });

  function checkDisplay(display) {
    if (standardDisplays.includes(display)) record("display", display);
  }

  new MutationObserver(function (changes) {
    for (const change of changes) checkDisplay(change.oldValue);
    checkDisplay(document.documentElement.dataset.display);
  }).observe(document.documentElement, {
    attributes: true,
    attributeOldValue: true,
    attributeFilter: ["data-display"]
  });
  restore();
  checkDisplay(document.documentElement.dataset.display);

  function achievementSummary() {
    return `${earned.size} of ${badges.length} unlocked`;
  }

  function achievementDetails() {
    return badges.map(([id, name]) => {
      const unlocked = earned.has(id);
      let label = unlocked ? `${name} — unlocked` : "??? — locked";

      if (!unlocked && id === "read") label += ` (${posts.size}/${postTarget} posts read)`;
      if (!unlocked && id === "display") {
        label += ` (${displays.size}/${standardDisplays.length} displays tried)`;
      }
      if (unlocked && id === "secret") label += `. ${secretReward}`;
      return label;
    });
  }

  window.retroAchievements = () => [achievementSummary(), ...achievementDetails()];

  function renderTracker() {
    ui.summary.textContent = achievementSummary();
    ui.list.replaceChildren();
    for (const label of achievementDetails()) {
      const item = document.createElement("li");
      item.textContent = label;
      ui.list.append(item);
    }
  }

  function showNextNotice() {
    if (noticeTimer || !notices.length) return;
    const id = notices.shift();
    const [, name] = badges.find(([badgeId]) => badgeId === id);
    const hasReward = id === "secret";
    ui.noticeName.textContent = name;
    ui.noticeReward.hidden = !hasReward;
    ui.notice.hidden = false;
    ui.announcement.textContent = `Achievement unlocked! ${name}${hasReward ? `. ${secretReward}` : ""}`;

    noticeTimer = window.setTimeout(function () {
      ui.notice.classList.add("is-exiting");
      noticeTimer = window.setTimeout(function () {
        ui.notice.hidden = true;
        ui.notice.classList.remove("is-exiting");
        ui.announcement.textContent = "";
        noticeTimer = undefined;
        showNextNotice();
      }, 200);
    }, hasReward ? 5000 : 4800);
  }

  function updateTracker() {
    if (earned.size === badges.length) ui.tracker.setAttribute("data-complete", "true");
    else ui.tracker.removeAttribute("data-complete");
    if (ui.tracker.open) renderTracker();
  }

  function updateUi() {
    if (!ui) return;
    updateTracker();
    showNextNotice();
  }

  function isOutsideTracker(event) {
    if (event.target !== ui.tracker) return false;
    const { left, right, top, bottom } = ui.tracker.getBoundingClientRect();
    return event.clientX < left || event.clientX >= right ||
      event.clientY < top || event.clientY >= bottom;
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (document.querySelector("[data-retro-not-found]")) record("lost-found");

    ui = {
      toggle: document.getElementById("retro-achievement-toggle"),
      tracker: document.getElementById("retro-achievement-tracker"),
      summary: document.getElementById("retro-achievement-summary"),
      list: document.getElementById("retro-achievement-list"),
      notice: document.getElementById("retro-achievement-notice"),
      noticeName: document.getElementById("retro-achievement-notice-name"),
      noticeReward: document.getElementById("retro-achievement-notice-reward"),
      announcement: document.getElementById("retro-achievement-announcement")
    };
    ui.noticeReward.textContent = secretReward;
    ui.toggle.hidden = typeof ui.tracker.showModal !== "function";
    updateTracker();
    let pointerStartedOutside = false;
    ui.toggle.addEventListener("click", function () {
      pointerStartedOutside = false;
      renderTracker();
      ui.tracker.showModal();
    });
    ui.tracker.addEventListener("pointerdown", function (event) {
      pointerStartedOutside = isOutsideTracker(event);
    });
    ui.tracker.addEventListener("click", function (event) {
      if (pointerStartedOutside && isOutsideTracker(event)) ui.tracker.close();
      pointerStartedOutside = false;
    });
    ui.tracker.addEventListener("close", function () {
      ui.toggle.focus();
    });

    // Give assistive technology time to discover the live region before announcing early awards.
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(showNextNotice);
    });
  });

  window.addEventListener("storage", function (event) {
    if (event.key === storageKey || event.key === secretKey) {
      restore();
      updateUi();
    }
    if (event.key === secretKey && event.newValue === "1") {
      window.dispatchEvent(new Event("retro:otter-unlocked"));
    }
  });
})();
