const columns = 9;
const rows = 14;
const targetLines = 18;
const pieces = [
  { name: 'Link',  cells: [[0, 0], [1, 0]] },
  { name: 'Rail',  cells: [[0, 0], [1, 0], [2, 0]] },
  { name: 'Elbow', cells: [[0, 0], [0, 1], [1, 1]] },
  { name: 'Hook',  cells: [[0, 0], [1, 0], [2, 0], [2, 1]] },
  { name: 'Fork',  cells: [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]] },
  { name: 'Stair', cells: [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2]] },
  { name: 'Bolt',  cells: [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2]] }
];
const keys = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'lower', ArrowUp: 'turn',
  z: 'reverse', x: 'turn', ' ': 'drop'
};
const readyText = 'Loader idle. Use a control to start.';
const emptyRow = () => Array(columns).fill(null);
const span = (cells, axis) => 1 + Math.max(...cells.map(cell => cell[axis]));

function makeTiles(container, width, height) {
  return Array.from({ length: width * height }, () => {
    const tile = document.createElement('i');
    container.append(tile);
    return tile;
  });
}

function paint(tile, state, kind = '') {
  if (tile.dataset.state !== state) tile.dataset.state = state;
  if (tile.dataset.kind !== kind) tile.dataset.kind = kind;
}

export default function mount(root, api) {
  const game = document.createElement('section');
  game.className = 'rivet-works';
  game.setAttribute('aria-label', 'Rivet Works');
  game.innerHTML = `
    <style>
      .rivet-works {
        --rivet-ink: var(--display-fg, #fff);
        --rivet-field: var(--display-bg, #0000a8);
        --rivet-grid: var(--display-recess, #000);
        --rivet-surface: var(--display-surface, #00007c);
        --rivet-metal: var(--display-panel, #bbb);
        --rivet-stamp: var(--display-panel-text, #000);
        --rivet-live: var(--display-accent, #fefe54);
        --rivet-edge: var(--display-border, #7f7fc7);
        width: 100%;
        max-width: 440px;
        margin-inline: auto;
        color: var(--rivet-ink);
        background: var(--rivet-field);
        font: 14px/1.35 monospace;
      }
      .rivet-works .rivet-desk { display: grid; gap: 7px; grid-template-columns: minmax(0, 9fr) minmax(85px, 4fr); }
      .rivet-works .rivet-desk > div { min-width: 0; }
      .rivet-works .rivet-label {
        display: block;
        padding: 4px;
        color: var(--rivet-stamp);
        background: var(--rivet-metal);
        text-align: center;
        font-size: 12px;
        letter-spacing: .05em;
      }
      .rivet-works .rivet-frame {
        padding: 4px;
        border: 2px solid var(--rivet-edge);
        background: repeating-linear-gradient(135deg, var(--rivet-grid) 0 4px, var(--rivet-edge) 4px 5px);
      }
      .rivet-works .rivet-well, .rivet-works .rivet-preview {
        display: grid;
        gap: 1px;
        background: var(--rivet-grid);
      }
      .rivet-works .rivet-well {
        grid-template-columns: repeat(${columns}, minmax(0, 1fr));
        grid-template-rows: repeat(${rows}, minmax(0, 1fr));
        aspect-ratio: ${columns} / ${rows};
      }
      .rivet-works .rivet-preview {
        grid-template: repeat(3, minmax(0, 1fr)) / repeat(3, minmax(0, 1fr));
        width: min(100%, 61px);
        aspect-ratio: 1;
        margin: 5px auto;
      }
      .rivet-works i { position: relative; background: var(--rivet-surface); }
      .rivet-works .rivet-well i:where(:nth-child(-n + ${columns * 2})) { background: var(--rivet-field); }
      .rivet-works .rivet-well i:nth-child(n + ${columns + 1}):nth-child(-n + ${columns * 2}) {
        border-bottom: 1px dotted var(--rivet-edge);
      }
      .rivet-works i[data-state="set"] { background: var(--rivet-metal); }
      .rivet-works i[data-state="live"] { background: var(--rivet-live); }
      .rivet-works i[data-state="ghost"] { outline: 1px dashed var(--rivet-ink); outline-offset: -3px; }
      .rivet-works i[data-kind]::after {
        content: "";
        position: absolute;
        inset: 26%;
        background: var(--rivet-stamp);
        clip-path: var(--rivet-mark);
      }
      .rivet-works i[data-state="live"]::after { background: var(--rivet-field); }
      .rivet-works i[data-kind=""]::after { content: none; }
      .rivet-works i[data-kind="Link"] { --rivet-mark: polygon(0 33%, 100% 33%, 100% 67%, 0 67%); }
      .rivet-works i[data-kind="Rail"] { --rivet-mark: polygon(33% 0, 67% 0, 67% 100%, 33% 100%); }
      .rivet-works i[data-kind="Elbow"] { --rivet-mark: polygon(0 0, 33% 0, 33% 67%, 100% 67%, 100% 100%, 0 100%); }
      .rivet-works i[data-kind="Hook"] { --rivet-mark: polygon(0 15%, 100% 15%, 100% 85%, 0 85%, 0 60%, 60% 60%, 60% 40%, 0 40%); }
      .rivet-works i[data-kind="Fork"] { --rivet-mark: polygon(0 0, 30% 0, 30% 65%, 70% 65%, 70% 0, 100% 0, 100% 100%, 0 100%); }
      .rivet-works i[data-kind="Stair"] { --rivet-mark: polygon(0 65%, 33% 65%, 33% 33%, 67% 33%, 67% 0, 100% 0, 100% 100%, 0 100%); }
      .rivet-works i[data-kind="Bolt"] { --rivet-mark: polygon(10% 30%, 50% 0, 90% 30%, 90% 70%, 50% 100%, 10% 70%); }
      .rivet-works .rivet-instruments {
        border: 1px solid var(--rivet-edge);
        background: var(--rivet-surface);
        text-align: center;
        font-size: 13px;
      }
      .rivet-works dl { margin: 0; padding: 0 4px 5px; }
      .rivet-works dt { border-top: 1px dashed var(--rivet-edge); padding-top: 5px; font-weight: normal; }
      .rivet-works dd { margin: 0 0 5px; color: var(--rivet-live); font-weight: bold; font-variant-numeric: tabular-nums; }
      .rivet-works p { margin: 6px 0; }
      .rivet-works .rivet-status { min-height: 2.7em; color: var(--rivet-live); }
      .rivet-works .rivet-guide { font-size: 13px; }
      .rivet-works .rivet-pad {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 5px;
      }
      .rivet-works button {
        min-height: 44px;
        min-width: 0;
        padding: 3px;
        border: 2px outset var(--rivet-metal);
        background: var(--rivet-metal);
        color: var(--rivet-stamp);
        font: bold 13px/1.2 monospace;
        cursor: pointer;
        touch-action: manipulation;
      }
      .rivet-works button:active { border-style: inset; }
      .rivet-works button[aria-disabled="true"] { cursor: default; }
      .rivet-works :focus-visible { outline: 2px dashed var(--rivet-live); outline-offset: 2px; }
      @media (forced-colors: active) {
        .rivet-works .rivet-well i, .rivet-works .rivet-preview i {
          forced-color-adjust: none;
          --rivet-surface: Canvas;
          --rivet-field: Canvas;
          --rivet-edge: CanvasText;
          --rivet-metal: CanvasText;
          --rivet-stamp: Canvas;
          --rivet-live: Highlight;
          --rivet-ink: CanvasText;
          border: 1px solid CanvasText;
        }
        .rivet-works i[data-state="live"]::after { background: HighlightText; }
        .rivet-works :focus-visible { outline-color: Highlight; }
      }
    </style>
    <div class="rivet-desk">
      <div>
        <b class="rivet-label">09 / PRESS WELL</b>
        <div class="rivet-frame" tabindex="0" data-arcade-autofocus
          role="group" aria-label="Press well: 9 columns, 14 rows"
          aria-keyshortcuts="ArrowLeft ArrowRight ArrowDown ArrowUp X Z Space"
          aria-describedby="rivet-guide">
          <div class="rivet-well" aria-hidden="true"></div>
        </div>
      </div>
      <div class="rivet-instruments">
        <b class="rivet-label">NEXT PART</b>
        <div class="rivet-preview" aria-hidden="true"></div>
        <p class="rivet-next"></p>
        <dl>
          <dt>Points</dt><dd class="rivet-score">0</dd>
          <dt>Lines</dt><dd class="rivet-lines">0 / ${targetLines}</dd>
          <dt>Level</dt><dd class="rivet-level">1</dd>
        </dl>
      </div>
    </div>
    <p class="rivet-status" role="status">${readyText}</p>
    <div class="rivet-pad" role="group" aria-label="Press controls">
      <button type="button" data-action="left">← Left</button>
      <button type="button" data-action="lower">↓ Lower</button>
      <button type="button" data-action="right">→ Right</button>
      <button type="button" data-action="reverse" aria-label="Turn counterclockwise">↶ Turn</button>
      <button type="button" data-action="drop">Drop</button>
      <button type="button" data-action="turn" aria-label="Turn clockwise">↷ Turn</button>
    </div>
    <p class="rivet-guide" id="rivet-guide">Fill 18 rows to complete the order. The dashed outline marks the landing.
      Focus the well: ← / → move, ↓ lower, ↑ / X turn, Z turn back, Space drop.</p>`;

  const well = game.querySelector('.rivet-frame');
  const tiles = makeTiles(game.querySelector('.rivet-well'), columns, rows);
  const preview = makeTiles(game.querySelector('.rivet-preview'), 3, 3);
  const nextLabel = game.querySelector('.rivet-next');
  const scoreLabel = game.querySelector('.rivet-score');
  const linesLabel = game.querySelector('.rivet-lines');
  const levelLabel = game.querySelector('.rivet-level');
  const status = game.querySelector('.rivet-status');
  const buttons = [...game.querySelectorAll('[data-action]')];
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const bag = [];
  let board = Array.from({ length: rows }, emptyRow);
  let score = 0;
  let lines = 0;
  let level = 1;
  let started = false;
  let paused = false;
  let ended = false;
  let destroyed = false;
  let timer;
  let deadline;
  let remaining;
  let lastMessage = readyText;

  function drawPart() {
    if (!bag.length) {
      bag.push(...pieces);
      for (let index = bag.length - 1; index > 0; index--) {
        const swap = Math.floor(Math.random() * (index + 1));
        [bag[index], bag[swap]] = [bag[swap], bag[index]];
      }
    }
    return bag.pop();
  }

  function spawn(part) {
    return { ...part, x: Math.floor((columns - span(part.cells, 0)) / 2), y: 0 };
  }

  let active = spawn(drawPart());
  let next = drawPart();

  function fits(cells, x, y) {
    return cells.every(([dx, dy]) => {
      const col = x + dx;
      const row = y + dy;
      return col >= 0 && col < columns && row >= 0 && row < rows && !board[row][col];
    });
  }

  function landing() {
    let y = active.y;
    while (fits(active.cells, active.x, y + 1)) y++;
    return y;
  }

  function renderWell() {
    const live = new Set();
    const ghost = new Set();
    if (active) {
      const end = landing();
      for (const [dx, dy] of active.cells) {
        live.add((active.y + dy) * columns + active.x + dx);
        ghost.add((end + dy) * columns + active.x + dx);
      }
    }
    for (let index = 0; index < tiles.length; index++) {
      const settled = board[Math.floor(index / columns)][index % columns];
      const tile = tiles[index];
      if (live.has(index)) paint(tile, 'live', active.name);
      else if (settled) paint(tile, 'set', settled);
      else paint(tile, ghost.has(index) ? 'ghost' : 'empty');
    }
  }

  function renderPreview() {
    const occupied = new Set(next.cells.map(([x, y]) => y * 3 + x));
    preview.forEach((tile, index) => {
      if (occupied.has(index)) paint(tile, 'live', next.name);
      else paint(tile, 'empty');
    });
    nextLabel.textContent = next.name;
  }

  function tell(message) {
    lastMessage = message;
    status.textContent = message;
  }

  function setControls(inactive) {
    for (const button of buttons) button.setAttribute('aria-disabled', String(inactive));
  }

  function finish(won, message) {
    ended = true;
    active = null;
    clearTimeout(timer);
    setControls(true);
    renderWell();
    tell(message);
    api.sound(won ? 'win' : 'lose');
    api.finish({ score, won });
  }

  function lock(distance) {
    for (const [dx, dy] of active.cells) board[active.y + dy][active.x + dx] = active.name;
    const retained = board.filter(row => row.some(cell => cell === null));
    const cleared = rows - retained.length;
    const bonus = 100 * cleared ** 2 * level;
    const previousLevel = level;
    board = [...Array.from({ length: cleared }, emptyRow), ...retained];
    score += 5 + distance + bonus;
    lines += cleared;
    level = 1 + Math.floor(lines / 4);
    scoreLabel.textContent = score;
    linesLabel.textContent = `${lines} / ${targetLines}`;
    levelLabel.textContent = level;
    api.report({ score });
    if (lines >= targetLines) {
      finish(true, `Order complete! ${lines} lines pressed. Final score: ${score}.`);
      return;
    }

    active = spawn(next);
    if (!fits(active.cells, active.x, active.y)) {
      finish(false, `Loader blocked! Final score: ${score}. Choose Restart to try again.`);
      return;
    }
    next = drawPart();
    renderPreview();
    renderWell();
    if (cleared) {
      const levelUp = level > previousLevel ? ` Now at level ${level}.` : '';
      tell(`${cleared} ${cleared === 1 ? 'line' : 'lines'} pressed. +${bonus} line points.${levelUp}`);
    } else {
      tell('Part set. Press a full row to clear it.');
    }
    api.sound(cleared ? 'score' : 'hit');
  }

  function interval() {
    return Math.max(300, 900 - (level - 1) * 135);
  }

  function schedule(delay = interval()) {
    if (paused || ended || destroyed) return;
    clearTimeout(timer);
    deadline = performance.now() + delay;
    timer = setTimeout(() => {
      if (fits(active.cells, active.x, active.y + 1)) {
        active.y++;
        renderWell();
      } else {
        lock(0);
      }
      schedule();
    }, delay);
  }

  function turn(clockwise) {
    const width = span(active.cells, 0);
    const height = span(active.cells, 1);
    const cells = active.cells.map(([x, y]) =>
      clockwise ? [height - 1 - y, x] : [y, width - 1 - x]);
    // Try the usual anchor first, then favor small corrections near the wall or floor.
    for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1], [0, -2], [-1, -1], [1, -1]]) {
      if (!fits(cells, active.x + dx, active.y + dy)) continue;
      active = { ...active, cells, x: active.x + dx, y: active.y + dy };
      return true;
    }
    return false;
  }

  function act(action) {
    if (paused || ended || destroyed) return;
    if (!started) {
      started = true;
      tell('Press running. Clear complete rows.');
      schedule();
    }
    if (action === 'drop') {
      const end = landing();
      const distance = end - active.y;
      active.y = end;
      lock(distance);
      schedule();
      return;
    }
    if (action === 'turn' || action === 'reverse') {
      if (!turn(action === 'turn')) return;
    } else {
      const x = active.x + (action === 'left' ? -1 : action === 'right' ? 1 : 0);
      const y = active.y + (action === 'lower' ? 1 : 0);
      if (!fits(active.cells, x, y)) return;
      active.x = x;
      active.y = y;
    }
    renderWell();
    api.sound('move');
  }

  well.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || paused || ended) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (!Object.hasOwn(keys, key)) return;
    const action = keys[key];
    event.preventDefault();
    if (!event.repeat || action === 'left' || action === 'right' || action === 'lower') act(action);
  }, options);
  for (const button of buttons) button.addEventListener('click', () => act(button.dataset.action), options);

  function pause() {
    if (paused || ended || destroyed) return;
    paused = true;
    if (started) remaining = Math.max(0, deadline - performance.now());
    clearTimeout(timer);
    setControls(true);
    status.textContent = 'Press paused.';
  }

  function resume() {
    if (!paused || ended || destroyed) return;
    paused = false;
    setControls(false);
    status.textContent = lastMessage;
    if (started) schedule(remaining);
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    clearTimeout(timer);
    listeners.abort();
    game.remove();
  }

  root.append(game);
  renderWell();
  renderPreview();
  return { pause, resume, destroy };
}
