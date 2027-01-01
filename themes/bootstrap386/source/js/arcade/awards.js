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
  ["jack", "Jack of All Trades", "Start all four games"],
  ["legend", "Arcade Legend", "Unlock every other Arcade achievement"]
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

function init(tabs, tracker) {
  const entries = ["blog", "arcade"].map(name => ({
    tab: document.getElementById(`retro-achievement-${name}-tab`),
    panel: document.getElementById(`retro-achievement-${name}-panel`),
    heading: document.getElementById(`retro-achievement-${name}-heading`),
    summaryId: name === "arcade" ? "retro-achievement-arcade-summary" : "retro-achievement-summary"
  }));
  const summary = document.getElementById("retro-achievement-arcade-summary");
  const list = document.getElementById("retro-achievement-arcade-list");
  let renderedCount;

  function selectTab(selected) {
    for (const entry of entries) {
      const active = entry === selected;
      entry.tab.setAttribute("aria-selected", String(active));
      entry.tab.tabIndex = active ? 0 : -1;
      entry.panel.hidden = !active;
      entry.heading.hidden = !active;
    }
    tracker.setAttribute("aria-describedby", selected.summaryId);
  }

  for (const [index, entry] of entries.entries()) {
    entry.tab.addEventListener("click", () => selectTab(entry));
    entry.tab.addEventListener("keydown", event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      let next;
      if (event.key === "ArrowLeft") next = (index + entries.length - 1) % entries.length;
      else if (event.key === "ArrowRight") next = (index + 1) % entries.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = entries.length - 1;
      else return;
      event.preventDefault();
      selectTab(entries[next]);
      entries[next].tab.focus();
    });
  }
  tabs.hidden = false;

  function render() {
    if (renderedCount === earned.size) return;
    renderedCount = earned.size;
    tracker.toggleAttribute("data-arcade-complete", earned.has("legend"));
    summary.textContent = `${earned.size} of ${badges.length} unlocked`;
    list.replaceChildren(...badges.map(([id, name, hint]) => {
      const item = document.createElement("li");
      const status = earned.has(id) ? "unlocked" : `locked (${hint})`;
      item.textContent = `${name} — ${status}`;
      return item;
    }));
  }

  function update(record) {
    restore();
    deriveBadges();
    const previous = new Set(earned);
    const previousStarted = started.size;
    record();
    deriveBadges();
    if (earned.size !== previous.size || started.size !== previousStarted) save();
    render();
    for (const [id, name] of badges) {
      if (earned.has(id) && !previous.has(id)) {
        window.dispatchEvent(new CustomEvent("retro:achievement-notice", { detail: { name } }));
      }
    }
  }

  update(() => earned.add("visit"));

  window.addEventListener("retro:arcade", event => {
    const { id, phase } = event.detail || {};
    if (!gameIds.includes(id) || !["start", "score", "finish"].includes(phase)) return;
    update(() => recordGame(event.detail));
  });

  window.addEventListener("storage", event => {
    if (event.key !== storageKey || event.newValue === null) return;
    const saved = parseProgress(event.newValue);
    mergeProgress(saved);
    deriveBadges();
    render();

    // Keep both tabs' progress when they write to storage at the same time.
    if (gameplayBadges.some(([id]) => earned.has(id) && !saved.earned.includes(id)) ||
        [...started].some(id => !saved.started.includes(id))) {
      restore();
      save();
    }
  });
}

const tracker = document.getElementById("retro-achievement-tracker");
const tabs = tracker?.querySelector(".retro-achievement-tabs");
if (tabs) init(tabs, tracker);
