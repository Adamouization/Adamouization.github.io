const storageKey = "retro-arcade-achievements-ii";

const isWin = ({ phase, won }) => phase === "finish" && won === true;
const reachScore = target => ({ phase, score }) =>
  (phase === "score" || phase === "finish") && score >= target;

const gameBadges = new Map([
  ["sudoku", ["Grid Whisperer", "Solve a Sudoku puzzle", isWin]],
  ["bricks", ["Through the Firedoor", "Clear the Intake chamber in Kiln Shift (2,000 points)", reachScore(2000)]],
  ["blocks", ["Factory Reset", "Clear at least 18 rows in one Rivet Works run", isWin]],
  ["sol", ["Suit Yourself", "Complete all four foundations in Klondike Solitaire", isWin]],
  ["chess", ["Checkmate.exe", "Checkmate the computer in Chess Terminal", isWin]],
  ["adventure", ["Last Ferry Out", "Restore the beacon and launch the ferry in Last Light at Reedbank", isWin]],
  ["invaders", ["Scouts Out", "Clear the Scouts wave in Beacon Breakers (1,750 points)", reachScore(1750)]],
  ["type", ["Prompt Service", "Finish Prompt Relay with at least 20 net WPM", isWin]],
  ["2048", ["Till the Power of Eleven", "Make a 2048 tile in Register 2048", isWin]],
  ["memory", ["Signal Recall", "Match all eight pairs in Signal Vault in 16 moves or fewer",
    event => isWin(event) && event.score <= 16]],
  ["fish", ["Creel Deal", "Finish Reedline Angler with at least 600 points and a life left", isWin]],
  ["bonk", ["Bonk Dividend", "Finish a Reedbank Bonk round with at least 180 points", isWin]],
  ["maze", ["Hatch Trick", "Escape all three sectors of Switchback Survey", isWin]]
]);
const finale = {
  id: "full-circuit",
  name: "Full Circuit",
  hint: "Unlock the other 25 Arcade achievements"
};

function parseProgress(value) {
  try {
    const saved = JSON.parse(value);
    if (Array.isArray(saved?.earned)) return new Set(saved.earned.filter(id => gameBadges.has(id)));
  } catch {
    // Ignore invalid saved progress.
  }
  return new Set();
}

function readProgress() {
  try {
    return parseProgress(localStorage.getItem(storageKey));
  } catch {
    return new Set();
  }
}

export function initArcadeII({ render, notify }) {
  const earned = readProgress();
  let legacyComplete = false;
  let renderedCount;

  function isComplete() {
    return legacyComplete && earned.size === gameBadges.size;
  }

  function mergeProgress(saved) {
    for (const id of saved) earned.add(id);
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        earned: [...gameBadges.keys()].filter(id => earned.has(id))
      }));
    } catch {
      // Keep progress in memory for this visit.
    }
  }

  function renderProgress() {
    const complete = isComplete();
    const count = earned.size + Number(complete);
    if (renderedCount === count) return;
    renderedCount = count;
    render([
      ...Array.from(gameBadges, ([id, [name, hint]]) => ({ id, name, hint, earned: earned.has(id) })),
      { ...finale, earned: complete }
    ]);
  }

  function updateLegacyComplete(complete, { announce = false } = {}) {
    mergeProgress(readProgress());
    const wasComplete = isComplete();
    legacyComplete = complete;
    const newFinale = !wasComplete && isComplete();
    renderProgress();
    if (announce && newFinale) notify(finale.name);
  }

  window.addEventListener("retro:arcade", event => {
    const stats = event.detail;
    const badge = gameBadges.get(stats?.id);
    if (!badge || !Number.isFinite(stats.score) || stats.score < 0) return;
    const [name, , qualifies] = badge;
    if (!qualifies(stats)) return;

    mergeProgress(readProgress());
    const newAward = !earned.has(stats.id);
    if (newAward) {
      earned.add(stats.id);
      save();
    }
    const newFinale = newAward && isComplete();
    renderProgress();
    if (newAward) {
      notify(name);
      if (newFinale) notify(finale.name);
    }
  });

  window.addEventListener("storage", event => {
    if (event.key !== storageKey || event.newValue === null) return;
    mergeProgress(parseProgress(event.newValue));

    // A concurrent write may have replaced the value from this event.
    const current = readProgress();
    mergeProgress(current);
    if (earned.size > current.size) save();
    renderProgress();
  });

  renderProgress();
  return updateLegacyComplete;
}
