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
  const terminalKey = "retro-terminal-badges";
  const challenges = [
    ["launch", "Command & Conquer"], ["help", "RTFM"], ["directory", "Directory Diver"],
    ["reader", "Old School Reader"], ["commands", "Power User"], ["color", "System Administrator"],
    ["random", "Feeling Lucky"], ["pet", "Otter Whisperer"], ["count", "Keyboard Warrior"],
    ["format", "What Have You Done?"]
  ];
  const terminalBadges = [...challenges, ["master", "Terminal Master"]];
  const terminalEarned = new Set();
  const used = new Set();
  let count = 0;
  let ui;
  let arcadeGame;
  let activeNotice;
  let noticeTimer;

  function restoreTerminal() {
    try {
      const saved = JSON.parse(localStorage.getItem(terminalKey));
      if (Array.isArray(saved?.earned)) {
        for (const [id] of challenges) if (saved.earned.includes(id)) terminalEarned.add(id);
      }
      if (Array.isArray(saved?.used)) {
        for (const name of saved.used) if (typeof name === "string") used.add(name);
      }
      if (Number.isSafeInteger(saved?.count)) count = Math.max(count, saved.count);
    } catch {
      // Continue with in-memory progress.
    }
    deriveTerminal();
  }

  function deriveTerminal() {
    if (used.size >= 15) terminalEarned.add("commands");
    if (count >= 100) terminalEarned.add("count");
    if (challenges.every(([id]) => terminalEarned.has(id))) terminalEarned.add("master");
  }

  function recordTerminal(id, command) {
    restoreTerminal();
    const before = new Set(terminalEarned);
    if (command) {
      used.add(command);
      count++;
    }
    if (challenges.some(([key]) => key === id)) terminalEarned.add(id);
    deriveTerminal();
    if (!command && before.size === terminalEarned.size) return;
    try {
      localStorage.setItem(terminalKey, JSON.stringify({ earned: [...terminalEarned], used: [...used], count }));
    } catch {
      // Both views still share this page's progress.
    }
    for (const [key, name] of terminalBadges) {
      if (terminalEarned.has(key) && !before.has(key)) announce(name);
    }
    updateUi();
  }

  function announce(name, reward = "") {
    const terminal = document.getElementById("retro-terminal");
    if (terminal?.open) {
      terminal.dispatchEvent(new CustomEvent("retro:unlock", { detail: { name, reward } }));
    } else {
      notices.push({ name, reward });
    }
  }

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
    for (const id of awards) {
      const [, name] = badges.find(([badgeId]) => badgeId === id);
      announce(name, id === "secret" ? secretReward : "");
    }
    updateUi();
  }

  window.addEventListener("retro:achievement-notice", function (event) {
    const { name } = event.detail || {};
    if (typeof name !== "string" || !name) return;
    notices.push({ name });
    if (ui) showNextNotice();
  });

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
  restoreTerminal();
  checkDisplay(document.documentElement.dataset.display);

  function otterDetails() {
    return badges.map(([id, name]) => {
      const unlocked = earned.has(id);
      let hint;
      if (id === "read") hint = `${posts.size}/${postTarget} posts read`;
      if (id === "display") hint = `${displays.size}/${standardDisplays.length} displays tried`;
      return { name: unlocked ? name : "???", unlocked, hint, reward: id === "secret" ? secretReward : "" };
    });
  }

  function terminalDetails() {
    return terminalBadges.map(([id, name]) => {
      const unlocked = terminalEarned.has(id);
      let hint;
      if (id === "master") hint = `${terminalEarned.size}/${challenges.length} challenges`;
      if (id === "commands") hint = `${used.size}/15 distinct commands`;
      if (id === "count") hint = `${count}/100 commands`;
      return { name: unlocked || id === "master" ? name : "???", unlocked, hint };
    });
  }

  function achievementLabel({ name, unlocked, hint, reward }) {
    if (unlocked) return `${name} — unlocked${reward ? `. ${reward}` : ""}`;
    return `${name} — locked${hint ? ` (${hint})` : ""}`;
  }

  function progress() {
    return {
      total: `${earned.size + terminalEarned.size} of ${badges.length + terminalBadges.length} unlocked`,
      otter: {
        summary: `${earned.size} of ${badges.length} unlocked`,
        details: otterDetails().map(achievementLabel)
      },
      terminal: {
        summary: `${terminalEarned.size} of ${terminalBadges.length} unlocked`,
        details: terminalDetails().map(achievementLabel)
      }
    };
  }

  window.retroAchievements = {
    progress,
    renderCollection,
    award: id => recordTerminal(id),
    count: name => recordTerminal(null, name.endsWith(".EXE") ? "RUN" : name)
  };

  function renderCollection(id, unlocked, details) {
    const element = field => document.getElementById(`retro-achievement-${id}-${field}`);
    const total = details.length;
    const meter = element("meter");
    meter.max = total;
    meter.value = unlocked;
    element("summary").textContent = `${unlocked} of ${total} unlocked`;
    element("percent").textContent = `${Math.round(unlocked / total * 100)}%`;
    element("victory").hidden = unlocked !== total;
    const lockedIcon = document.getElementById("retro-achievement-locked-icon").content;
    const unlockedIcon = document.getElementById("retro-achievement-unlocked-icon").content;
    element("list").replaceChildren(...details.map(detail => {
      const item = document.createElement("li");
      const label = document.createElement("span");
      label.textContent = achievementLabel(detail);
      const icon = detail.unlocked ? unlockedIcon : lockedIcon;
      item.append(icon.cloneNode(true), label);
      return item;
    }));
  }

  function renderTracker() {
    renderCollection("otter", earned.size, otterDetails());
    renderCollection("terminal", terminalEarned.size, terminalDetails());
  }

  function initTabs(tracker) {
    const tabs = [...tracker.querySelectorAll('[role="tab"]')];
    const defaultTab = tabs.find(tab => tab.getAttribute("aria-selected") === "true");

    function selectTab(selected) {
      for (const tab of tabs) {
        const active = tab === selected;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
      }
      tracker.setAttribute("aria-describedby", selected.id.replace(/-tab$/, "-summary"));
    }

    for (const [index, tab] of tabs.entries()) {
      tab.addEventListener("click", () => selectTab(tab));
      tab.addEventListener("keydown", event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        let next;
        if (event.key === "ArrowLeft") next = (index + tabs.length - 1) % tabs.length;
        else if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tabs.length - 1;
        else return;
        event.preventDefault();
        selectTab(tabs[next]);
        tabs[next].focus();
      });
    }

    return () => selectTab(defaultTab);
  }

  function hideNotice() {
    window.clearTimeout(noticeTimer);
    ui.notice.hidden = true;
    ui.notice.classList.remove("is-exiting");
    ui.announcement.textContent = "";
    activeNotice = undefined;
  }

  function showNextNotice() {
    if (arcadeGame?.hidden === false || activeNotice || !notices.length) return;
    activeNotice = notices.shift();
    const { name, reward } = activeNotice;
    ui.noticeName.textContent = name;
    ui.noticeReward.textContent = reward || "";
    ui.noticeReward.hidden = !reward;
    ui.notice.hidden = false;
    ui.announcement.textContent = `Achievement unlocked! ${name}${reward ? `. ${reward}` : ""}`;

    noticeTimer = window.setTimeout(function () {
      ui.notice.classList.add("is-exiting");
      noticeTimer = window.setTimeout(function () {
        hideNotice();
        showNextNotice();
      }, 200);
    }, reward ? 5000 : 4800);
  }

  function updateUi() {
    if (!ui) return;
    if (ui.tracker.open) renderTracker();
    window.dispatchEvent(new Event("retro:progress-changed"));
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
      notice: document.getElementById("retro-achievement-notice"),
      noticeName: document.getElementById("retro-achievement-notice-name"),
      noticeReward: document.getElementById("retro-achievement-notice-reward"),
      announcement: document.getElementById("retro-achievement-announcement")
    };
    arcadeGame = document.querySelector("[data-arcade] .retro-arcade-game");
    if (arcadeGame) {
      new MutationObserver(function () {
        if (arcadeGame.hidden) {
          showNextNotice();
        } else if (activeNotice) {
          // Give an interrupted notice a full turn when the player returns.
          notices.unshift(activeNotice);
          hideNotice();
        }
      }).observe(arcadeGame, { attributeFilter: ["hidden"] });
    }
    ui.toggle.hidden = typeof ui.tracker.showModal !== "function";
    const resetTabs = initTabs(ui.tracker);
    let pointerStartedOutside = false;
    ui.toggle.addEventListener("click", function () {
      pointerStartedOutside = false;
      renderTracker();
      resetTabs();
      ui.tracker.showModal();
      ui.tracker.scrollTop = 0;
      ui.tracker.querySelector('[role="tabpanel"]:not([hidden])').scrollTop = 0;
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
    if (event.key === terminalKey) {
      restoreTerminal();
      updateUi();
    }
    if (event.key === storageKey || event.key === secretKey) {
      restore();
      updateUi();
    }
    if (event.key === secretKey && event.newValue === "1") {
      window.dispatchEvent(new Event("retro:otter-unlocked"));
    }
  });
})();
