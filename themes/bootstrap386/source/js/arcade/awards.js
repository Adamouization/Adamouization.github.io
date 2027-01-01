import { initArcadeII } from "./awards-ii.js";

const storageKey = "retro-arcade-achievements";
const gameIds = ["snake", "mines", "pong", "otter"];
const badges = [
  ["visit", "Arcade Archaeologist", "Visit the Arcade"],
  ["first-bite", "First Bite", "Collect 1 fruit in Snake"],
  ["hungry-snake", "Hungry Snake", "Collect 25 fruit in a single Snake run"],
  ["bomb-disposal", "Bomb Disposal", "Win a Mines game"],
  ["speed-deminer", "Speed Deminer", "Win beginner Mines in under 60 seconds"],
  ["first-blood", "First Blood", "Score a point in Pong"],
  ["perfect-game", "Perfect Game", "Win Pong 7–0"],
  ["training-wheels", "Training Wheels", "Cover 100 m in one Otter ride"],
  ["tour-de-london", "Tour de London", "Cover 1,000 m in one Otter ride"],
  ["iron-otter", "Iron Otter", "Cover 5,000 m in one Otter ride"],
  ["jack", "Jack of All Trades", "Start Orchard Coil, Seismic Survey, Relay Rally and Otter Run"],
  ["legend", "Arcade Legend", "Unlock the other 11 original Arcade achievements"]
];
const gameplayBadges = badges.slice(0, -2);
const earned = new Set();
const started = new Set();

function parseProgress(value) {
  try {
    const saved = JSON.parse(value);
    if (Array.isArray(saved?.earned) && Array.isArray(saved?.started)) return saved;
  } catch {
    // Ignore invalid saved progress.
  }
  return { earned: [], started: [] };
}

function mergeProgress(saved) {
  for (const [id] of gameplayBadges) {
    if (saved.earned.includes(id)) earned.add(id);
  }
  for (const id of gameIds) {
    if (saved.started.includes(id)) started.add(id);
  }
}

function restore() {
  try {
    mergeProgress(parseProgress(localStorage.getItem(storageKey)));
  } catch {
    // The current page still tracks progress if storage is blocked.
  }
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      earned: gameplayBadges.map(([id]) => id).filter(id => earned.has(id)),
      started: gameIds.filter(id => started.has(id))
    }));
  } catch {
    // Keep progress in memory for this visit.
  }
}

function deriveBadges() {
  if (started.size === gameIds.length) earned.add("jack");
  if (earned.size === badges.length - 1) earned.add("legend");
}

function recordGame({ id, phase, score, won, opponent, difficulty, elapsedMs }) {
  if (phase === "start") {
    started.add(id);
    return;
  }

  switch (id) {
    case "snake":
      if (score >= 1) earned.add("first-bite");
      if (score >= 25) earned.add("hungry-snake");
      break;
    case "mines":
      if (phase === "finish" && won === true) {
        earned.add("bomb-disposal");
        const duration = elapsedMs ?? score * 1000;
        if (difficulty === "beginner" && duration >= 0 && duration < 60000) {
          earned.add("speed-deminer");
        }
      }
      break;
    case "pong":
      if (score >= 1) earned.add("first-blood");
      if (phase === "finish" && won === true && score === 7 && opponent === 0) {
        earned.add("perfect-game");
      }
      break;
    case "otter":
      if (score >= 100) earned.add("training-wheels");
      if (score >= 1000) earned.add("tour-de-london");
      if (score >= 5000) earned.add("iron-otter");
      break;
  }
}

function notify(name) {
  window.dispatchEvent(new CustomEvent("retro:achievement-notice", { detail: { name } }));
}

function init() {
  let additionalBadges;
  let legacyComplete;
  let renderedLegacyCount;

  function render() {
    renderedLegacyCount = earned.size;
    const items = [
      ...badges.map(([id, name, hint]) => ({ name, hint, earned: earned.has(id) })),
      ...additionalBadges
    ];
    const count = items.filter(item => item.earned).length;
    const details = items.map(({ name, hint, earned }) => ({ name, hint, unlocked: earned }));
    window.retroAchievements.renderCollection("arcade", count, details);
  }

  function update(record) {
    restore();
    deriveBadges();
    const previous = new Set(earned);
    const previousStarted = started.size;
    record();
    deriveBadges();
    if (earned.size !== previous.size || started.size !== previousStarted) save();
    for (const [id, name] of badges) {
      if (earned.has(id) && !previous.has(id)) {
        notify(name);
      }
    }
    return !previous.has("legend") && earned.has("legend");
  }

  update(() => earned.add("visit"));
  const updateLegacyComplete = initArcadeII({
    render(items) {
      additionalBadges = items;
      render();
    },
    notify
  });

  function syncProgress(announce = false) {
    const complete = earned.has("legend");
    if (legacyComplete !== complete) {
      legacyComplete = complete;
      updateLegacyComplete(complete, { announce });
    }
    if (renderedLegacyCount !== earned.size) render();
  }

  syncProgress();

  window.addEventListener("retro:arcade", event => {
    const { id, phase } = event.detail || {};
    if (!gameIds.includes(id) || !["start", "score", "finish"].includes(phase)) return;
    syncProgress(update(() => recordGame(event.detail)));
  });

  window.addEventListener("storage", event => {
    if (event.key !== storageKey || event.newValue === null) return;
    const saved = parseProgress(event.newValue);
    mergeProgress(saved);
    deriveBadges();
    syncProgress();

    // Keep both tabs' progress when they write to storage at the same time.
    if (gameplayBadges.some(([id]) => earned.has(id) && !saved.earned.includes(id)) ||
        [...started].some(id => !saved.started.includes(id))) {
      restore();
      save();
    }
  });
}

if (document.getElementById("retro-achievement-arcade-panel")) init();
