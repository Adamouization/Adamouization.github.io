const SIZE = 9;
const MINE_COUNT = 10;
const SAFE_COUNT = SIZE * SIZE - MINE_COUNT;

const STYLES = `
  .seismic {
    box-sizing: border-box;
    width: 100%;
    max-width: 460px;
    margin-inline: auto;
    padding: clamp(6px, 2vw, 14px);
    border: 1px solid var(--display-panel, #bbb);
    background: var(--display-bg, #0000a8);
    color: var(--display-fg, #fff);
    font: 14px/1.4 monospace;
  }
  .seismic .seismic-console {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px 12px;
    border-block: 1px solid var(--display-panel, #bbb);
    padding: 6px 0;
  }
  .seismic .seismic-label {
    color: var(--display-accent, #fefe54);
    font-weight: bold;
    letter-spacing: .06em;
  }
  .seismic .seismic-readout {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    font-variant-numeric: tabular-nums;
  }
  .seismic .seismic-status {
    margin: 8px 0;
    min-height: 3em;
  }
  .seismic .seismic-map {
    display: grid;
    grid-template-columns: 1.5em minmax(0, 1fr);
    grid-template-rows: 1.5em auto;
    background: var(--display-recess, #000);
    color: var(--display-fg, #fff);
    border: 1px solid var(--display-panel, #bbb);
    padding: 2px;
  }
  .seismic .seismic-axis {
    display: grid;
    text-align: center;
    align-items: center;
    color: var(--display-code-literal, #fff);
    font-size: 12px;
  }
  .seismic .seismic-axis-x {
    grid-column: 2;
    grid-template-columns: repeat(9, minmax(0, 1fr));
  }
  .seismic .seismic-axis-y {
    grid-row: 2;
    grid-template-rows: repeat(9, minmax(0, 1fr));
  }
  .seismic .seismic-grid {
    display: grid;
    gap: 1px;
  }
  .seismic .seismic-row {
    display: grid;
    grid-template-columns: repeat(9, minmax(0, 1fr));
    gap: 1px;
  }
  .seismic .seismic-tile,
  .seismic .seismic-flag-mode {
    margin: 0;
    background: var(--display-panel, #bbb);
    color: var(--display-panel-text, #000);
    border: 1px solid var(--display-panel, #bbb);
    border-radius: 0;
    box-shadow: none;
    text-shadow: none;
    cursor: pointer;
    touch-action: manipulation;
  }
  .seismic .seismic-tile {
    display: grid;
    place-items: center;
    width: 100%;
    aspect-ratio: 1;
    padding: 0;
    border-color: var(--display-bevel-light, #fff) var(--display-bevel-dark, #555)
      var(--display-bevel-dark, #555) var(--display-bevel-light, #fff);
    font: bold clamp(13px, 4vw, 20px)/1 monospace;
  }
  .seismic .seismic-tile[data-state="clear"],
  .seismic .seismic-tile[data-state="reading"] {
    background: var(--display-surface, var(--display-bg, #0000a8));
    color: var(--display-fg, #fff);
    border-color: var(--display-border, var(--display-bg, #0000a8));
    cursor: default;
  }
  .seismic .seismic-tile[data-state="reading"] {
    color: var(--display-accent, #fefe54);
  }
  .seismic .seismic-tile[data-state="mine"],
  .seismic .seismic-tile[data-state="wrong"] {
    background: var(--display-bg, #0000a8);
    color: var(--display-fg, #fff);
    border-color: var(--display-panel, #bbb);
  }
  .seismic .seismic-tile[data-state="hit"] {
    background: var(--display-accent, #fefe54);
    color: var(--display-bg, #0000a8);
    border-color: var(--display-fg, #fff);
  }
  @media (hover: hover) {
    .seismic .seismic-grid[aria-disabled="false"] .seismic-tile:is([data-state="survey"], [data-state="flag"]):hover {
      background: var(--display-accent, #fefe54);
      color: var(--display-bg, #0000a8);
    }
  }
  .seismic .seismic-tile:focus-visible,
  .seismic .seismic-flag-mode:focus-visible {
    position: relative;
    z-index: 1;
    outline: 2px solid var(--display-fg, #fff);
    outline-offset: -2px;
    box-shadow: inset 0 0 0 4px var(--display-recess, #000);
  }
  .seismic .seismic-controls {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 12px;
    margin: 8px 0 0;
  }
  .seismic .seismic-flag-mode {
    font: inherit;
    min-height: 44px;
    padding: 4px 9px;
  }
  .seismic .seismic-flag-mode[aria-pressed="true"] {
    background: var(--display-accent, #fefe54);
    color: var(--display-bg, #0000a8);
  }
  .seismic [aria-disabled="true"] .seismic-tile,
  .seismic .seismic-flag-mode:disabled {
    cursor: default;
  }
  .seismic .seismic-help {
    margin: 6px 0 0;
    font-size: 13px;
  }
  @media (forced-colors: active) {
    .seismic .seismic-tile:focus-visible,
    .seismic .seismic-flag-mode:focus-visible {
      outline-color: Highlight;
    }
  }
`;

function adjacentTiles(index) {
  const row = Math.floor(index / SIZE);
  const column = index % SIZE;
  const neighbors = [];
  for (let y = Math.max(0, row - 1); y <= Math.min(SIZE - 1, row + 1); y++) {
    for (let x = Math.max(0, column - 1); x <= Math.min(SIZE - 1, column + 1); x++) {
      const neighbor = y * SIZE + x;
      if (neighbor !== index) neighbors.push(neighbor);
    }
  }
  return neighbors;
}

export default function mount(root, api) {
  const frame = document.createElement('section');
  frame.className = 'seismic';
  frame.setAttribute('aria-label', 'Seismic Survey');
  frame.innerHTML = `
    <style>${STYLES}</style>
    <div class="seismic-console">
      <strong class="seismic-label">FIELD 01 / BEGINNER 9×9</strong>
      <div class="seismic-readout">
        <span>Unmarked: <b data-unmarked>10</b></span>
        <span role="timer">Elapsed: <b data-seconds>0</b> s</span>
      </div>
    </div>
    <p class="seismic-status" role="status">Choose a tile to start the survey.</p>
    <div class="seismic-map">
      <div class="seismic-axis seismic-axis-x" aria-hidden="true"></div>
      <div class="seismic-axis seismic-axis-y" aria-hidden="true"></div>
      <div class="seismic-grid" role="grid" aria-label="Survey field"
        aria-describedby="seismic-board-help"></div>
    </div>
    <div class="seismic-controls">
      <button class="seismic-flag-mode" type="button" aria-pressed="false">
        Flag mode<span aria-hidden="true">: OFF</span>
      </button>
      <span>Reveal all safe tiles.</span>
    </div>
    <p class="seismic-help" id="seismic-board-help">
      Click or tap to reveal. Right-click or use Flag mode to mark mines.
      On the field: arrows move, Enter or Space acts, F flags.
    </p>
  `;
  root.replaceChildren(frame);

  const grid = frame.querySelector('[role="grid"]');
  const status = frame.querySelector('[role="status"]');
  const unmarked = frame.querySelector('[data-unmarked]');
  const seconds = frame.querySelector('[data-seconds]');
  const mode = frame.querySelector('.seismic-flag-mode');
  const labelsX = frame.querySelector('.seismic-axis-x');
  const labelsY = frame.querySelector('.seismic-axis-y');
  const events = new AbortController();
  const options = { signal: events.signal };

  const tiles = [];
  let activeTile = 0;
  let flagMode = false;
  let flags = 0;
  let revealed = 0;
  let firstReveal = true;
  let paused = false;
  let ended = false;
  let destroyed = false;
  let hit = -1;
  let activeSince = null;
  let elapsedMs = 0;
  let clockId = null;
  let surveyMessage = status.textContent;

  for (let row = 0; row < SIZE; row++) {
    const rowLabel = String(row + 1);
    const columnLabel = String.fromCharCode(65 + row);
    const x = document.createElement('span');
    x.textContent = columnLabel;
    labelsX.append(x);
    const y = document.createElement('span');
    y.textContent = rowLabel;
    labelsY.append(y);

    const rowElement = document.createElement('div');
    rowElement.className = 'seismic-row';
    rowElement.setAttribute('role', 'row');
    for (let column = 0; column < SIZE; column++) {
      const index = tiles.length;
      const cell = document.createElement('div');
      cell.setAttribute('role', 'gridcell');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'seismic-tile';
      button.dataset.tile = index;
      button.tabIndex = index === activeTile ? 0 : -1;
      if (index === activeTile) button.dataset.arcadeAutofocus = '';
      const symbol = document.createElement('span');
      symbol.setAttribute('aria-hidden', 'true');
      button.append(symbol);
      cell.append(button);
      rowElement.append(cell);
      tiles.push({
        button,
        symbol,
        coordinate: `${String.fromCharCode(65 + column)}${rowLabel}`,
        neighbors: adjacentTiles(index),
        mine: false,
        count: 0,
        revealed: false,
        flagged: false,
      });
    }
    grid.append(rowElement);
  }

  function announce(message) {
    surveyMessage = message;
    status.textContent = message;
  }

  function renderTile(tile, state, label, symbol) {
    if (tile.button.dataset.state === state) return;
    tile.button.dataset.state = state;
    tile.button.setAttribute('aria-label', `${tile.coordinate}: ${label}`);
    tile.symbol.textContent = symbol;
  }

  function renderBoard() {
    tiles.forEach((tile, index) => {
      if (index === hit) renderTile(tile, 'hit', 'triggered mine', '✷');
      else if (hit >= 0 && tile.mine) renderTile(tile, 'mine', 'mine', '✦');
      else if (hit >= 0 && tile.flagged) renderTile(tile, 'wrong', 'incorrect flag', '×');
      else if (tile.flagged) renderTile(tile, 'flag', 'flagged', '⚑');
      else if (!tile.revealed) renderTile(tile, 'survey', 'unopened', '·');
      else if (!tile.count) renderTile(tile, 'clear', 'clear, no adjacent mines', '');
      else {
        const unit = tile.count === 1 ? 'mine' : 'mines';
        renderTile(tile, 'reading', `${tile.count} adjacent ${unit}`, tile.count);
      }
    });
    unmarked.textContent = MINE_COUNT - flags;
  }

  function elapsed() {
    if (activeSince === null) return elapsedMs;
    return elapsedMs + performance.now() - activeSince;
  }

  function updateClock() {
    const display = String(Math.floor(elapsed() / 1000));
    if (seconds.textContent !== display) seconds.textContent = display;
  }

  function startClock() {
    activeSince = performance.now();
    clockId = window.setInterval(updateClock, 200);
  }

  function stopClock() {
    elapsedMs = elapsed();
    activeSince = null;
    window.clearInterval(clockId);
    clockId = null;
    updateClock();
  }

  function plantMines(firstIndex) {
    // Keep the first tile and its neighbors safe so opening a survey always
    // reveals a useful starting area. Sample without replacement.
    const excluded = new Set([firstIndex, ...tiles[firstIndex].neighbors]);
    const candidates = tiles.map((_, index) => index).filter(index => !excluded.has(index));
    for (let i = 0; i < MINE_COUNT; i++) {
      const draw = i + Math.floor(Math.random() * (candidates.length - i));
      [candidates[i], candidates[draw]] = [candidates[draw], candidates[i]];
      tiles[candidates[i]].mine = true;
    }
    tiles.forEach(tile => {
      tile.count = tile.neighbors.filter(index => tiles[index].mine).length;
    });
  }

  function clearArea(firstIndex) {
    const frontier = [firstIndex];
    let cleared = 0;
    while (frontier.length) {
      const tile = tiles[frontier.pop()];
      if (tile.revealed || tile.flagged || tile.mine) continue;
      tile.revealed = true;
      cleared++;
      if (!tile.count) frontier.push(...tile.neighbors);
    }
    revealed += cleared;
    return cleared;
  }

  function syncControls() {
    const disabled = paused || ended;
    grid.setAttribute('aria-disabled', String(disabled));
    mode.disabled = disabled;
  }

  function finish(won) {
    ended = true;
    stopClock();
    const score = won ? Math.max(1, Math.ceil(elapsedMs / 1000)) : 0;
    if (won) {
      tiles.forEach(tile => { tile.flagged = tile.mine; });
      flags = MINE_COUNT;
      seconds.textContent = score;
      announce(`Survey complete. All safe tiles cleared in ${score} s.`);
    } else {
      announce(`Mine triggered at ${tiles[hit].coordinate}. Survey failed.`);
    }
    renderBoard();
    syncControls();
    api.sound(won ? 'win' : 'lose');
    api.finish({ score, won, elapsedMs, difficulty: 'beginner' });
  }

  function reveal(index) {
    const tile = tiles[index];
    if (tile.revealed || tile.flagged) return;
    if (firstReveal) {
      plantMines(index);
      firstReveal = false;
      startClock();
    }
    if (tile.mine) {
      hit = index;
      finish(false);
      return;
    }
    const cleared = clearArea(index);
    if (revealed === SAFE_COUNT) {
      finish(true);
      return;
    }
    renderBoard();
    if (cleared > 1) announce(`${tile.coordinate}: opened ${cleared} tiles.`);
    else if (tile.count === 1) announce(`${tile.coordinate}: one adjacent mine.`);
    else announce(`${tile.coordinate}: ${tile.count} adjacent mines.`);
    api.sound('move');
  }

  function toggleFlag(index) {
    const tile = tiles[index];
    if (tile.revealed) return;
    if (!tile.flagged && flags === MINE_COUNT) {
      announce('All flags are in use. Remove a flag to place it here.');
      return;
    }
    tile.flagged = !tile.flagged;
    flags += tile.flagged ? 1 : -1;
    renderBoard();
    const action = tile.flagged ? 'placed' : 'removed';
    announce(`${tile.coordinate}: flag ${action}. Unmarked: ${MINE_COUNT - flags}.`);
    api.sound('flag');
  }

  function setActiveTile(index) {
    if (index === activeTile) return;
    const previous = tiles[activeTile].button;
    previous.tabIndex = -1;
    delete previous.dataset.arcadeAutofocus;
    activeTile = index;
    const next = tiles[index].button;
    next.tabIndex = 0;
    next.dataset.arcadeAutofocus = '';
  }

  function eventTile(event) {
    const button = event.target.closest('button[data-tile]');
    return button ? Number(button.dataset.tile) : -1;
  }

  grid.addEventListener('focusin', event => {
    const index = eventTile(event);
    if (index >= 0) setActiveTile(index);
  }, options);

  grid.addEventListener('click', event => {
    const index = eventTile(event);
    if (paused || ended || index < 0) return;
    setActiveTile(index);
    if (flagMode) toggleFlag(index);
    else reveal(index);
  }, options);

  grid.addEventListener('contextmenu', event => {
    const index = eventTile(event);
    if (paused || ended || index < 0) return;
    event.preventDefault();
    toggleFlag(index);
  }, options);

  grid.addEventListener('keydown', event => {
    const index = eventTile(event);
    if (paused || index < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key.toLowerCase() === 'f' && !ended) {
      event.preventDefault();
      if (!event.repeat) toggleFlag(index);
      return;
    }
    const row = Math.floor(index / SIZE);
    const column = index % SIZE;
    let next = index;
    switch (event.key) {
      case 'ArrowUp': if (row > 0) next -= SIZE; break;
      case 'ArrowDown': if (row < SIZE - 1) next += SIZE; break;
      case 'ArrowLeft': if (column > 0) next--; break;
      case 'ArrowRight': if (column < SIZE - 1) next++; break;
      default: return;
    }
    event.preventDefault();
    tiles[next].button.focus();
  }, options);

  mode.addEventListener('click', () => {
    if (paused || ended) return;
    flagMode = !flagMode;
    mode.setAttribute('aria-pressed', String(flagMode));
    mode.firstElementChild.textContent = flagMode ? ': ON' : ': OFF';
  }, options);

  renderBoard();
  syncControls();
  return {
    pause() {
      if (paused || ended || destroyed) return;
      paused = true;
      stopClock();
      syncControls();
      status.textContent = 'Survey paused.';
    },
    resume() {
      if (!paused || ended || destroyed) return;
      paused = false;
      if (!firstReveal) startClock();
      syncControls();
      status.textContent = surveyMessage;
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopClock();
      events.abort();
      frame.remove();
    },
  };
}
