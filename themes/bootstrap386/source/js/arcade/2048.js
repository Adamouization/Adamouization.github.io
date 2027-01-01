const SIZE = 4;
const TARGET = 2048;
const directions = {
  left: { axis: 'row', reverse: false },
  right: { axis: 'row', reverse: true },
  up: { axis: 'column', reverse: false },
  down: { axis: 'column', reverse: true }
};
const keys = {
  ArrowLeft: 'left', a: 'left',
  ArrowRight: 'right', d: 'right',
  ArrowUp: 'up', w: 'up',
  ArrowDown: 'down', s: 'down'
};

function shift(board, { axis, reverse }) {
  const next = Array(board.length).fill(0);
  const fused = new Set();
  let points = 0;

  for (let line = 0; line < SIZE; line++) {
    const slots = Array.from({ length: SIZE }, (_, i) => {
      const offset = reverse ? SIZE - 1 - i : i;
      return axis === 'row' ? line * SIZE + offset : offset * SIZE + line;
    });
    const values = slots.map(slot => board[slot]).filter(Boolean);
    let destination = 0;
    for (let i = 0; i < values.length; i++) {
      const slot = slots[destination++];
      const value = values[i];
      if (value === values[i + 1]) {
        next[slot] = value * 2;
        fused.add(slot);
        points += next[slot];
        i++; // Consume both source tiles; their result cannot merge again on this shift.
      } else {
        next[slot] = value;
      }
    }
  }

  return { next, fused, points, changed: next.some((value, i) => value !== board[i]) };
}

function spawn(board) {
  const empty = [];
  board.forEach((value, i) => {
    if (!value) empty.push(i);
  });
  const slot = empty[Math.floor(Math.random() * empty.length)];
  board[slot] = Math.random() < .9 ? 2 : 4;
  return slot;
}

function hasMoves(board) {
  return board.some((value, i) =>
    !value ||
    (i % SIZE < SIZE - 1 && value === board[i + 1]) ||
    (i + SIZE < board.length && value === board[i + SIZE])
  );
}

export default function mount(root, api) {
  const panel = document.createElement('div');
  panel.className = 'register-2048';
  panel.innerHTML = `
    <style>
      .register-2048 {
        max-width: 650px;
        margin-inline: auto;
        color: var(--arcade-fg, #fff);
        font: 14px/1.45 "Lucida Console", Monaco, monospace;
        overflow-wrap: anywhere;
      }
      .register-2048 .register-banner {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 2px 12px;
        padding: 5px 8px;
        background: var(--arcade-panel, #bbb);
        color: var(--arcade-panel-text, #000);
        font-size: 12px;
        font-weight: bold;
      }
      .register-2048 .register-body {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        padding: clamp(6px, 2vw, 12px);
        border: 1px solid var(--arcade-line, #7f7fc7);
        background: var(--arcade-surface, #00007c);
      }
      .register-2048 .register-field {
        flex: 3 1 270px;
        min-width: 0;
      }
      .register-2048 .register-board {
        border: 1px solid var(--arcade-line, #7f7fc7);
        background: var(--display-recess, #000);
        padding: 4px;
        touch-action: none;
        user-select: none;
      }
      .register-2048 .register-tiles, .register-2048 .register-row {
        display: grid;
        gap: 4px;
      }
      .register-2048 .register-row { grid-template-columns: repeat(4, minmax(0, 1fr)); }
      .register-2048 .register-cell {
        box-sizing: border-box;
        position: relative;
        display: grid;
        min-width: 0;
        aspect-ratio: 1;
        place-items: center;
        border: 1px dashed var(--arcade-line, #7f7fc7);
        background: var(--arcade-surface, #00007c);
        color: var(--arcade-fg, #fff);
        font-size: clamp(11px, 4.5vw, 27px);
        line-height: 1;
      }
      .register-2048 .register-cell[data-rank] {
        border: 2px outset var(--arcade-line, #7f7fc7);
        background: var(--arcade-bg, #0000a8);
        font-weight: bold;
      }
      .register-2048 .register-cell[data-rank="mid"] {
        background: var(--arcade-panel, #bbb);
        color: var(--arcade-panel-text, #000);
      }
      .register-2048 .register-cell[data-rank="high"] {
        background: var(--arcade-accent, #fefe54);
        color: var(--arcade-bg, #0000a8);
      }
      .register-2048 .register-cell[data-mark]::after {
        content: "";
        position: absolute;
        inset: auto 4px 4px auto;
        inline-size: 4px;
        block-size: 4px;
        background: currentColor;
      }
      .register-2048 .register-cell[data-mark="fused"]::after {
        inline-size: 9px;
        border: 1px solid currentColor;
        background: none;
      }
      .register-2048 .register-controls {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 4px;
        margin-top: 7px;
      }
      .register-2048 button {
        min-width: 0;
        min-height: 44px;
        padding: 0;
        font: bold 21px/1 monospace;
        color: var(--arcade-panel-text, #000);
        background: var(--arcade-panel, #bbb);
        border: 2px outset var(--arcade-panel, #bbb);
        touch-action: manipulation;
      }
      .register-2048 button[aria-disabled="true"] { opacity: .65; }
      .register-2048 button:not([aria-disabled="true"]):active { border-style: inset; }
      .register-2048 .register-board:focus-visible, .register-2048 button:focus-visible {
        outline: 2px dashed var(--arcade-accent, #fefe54);
        outline-offset: 1px;
      }
      .register-2048 .register-diagnostics {
        flex: 2 1 170px;
        min-width: 0;
      }
      .register-2048 .register-data {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 5px;
        margin: 0;
      }
      .register-2048 .register-data > div {
        padding: 5px 7px;
        border: 1px solid var(--arcade-line, #7f7fc7);
        background: var(--arcade-bg, #0000a8);
      }
      .register-2048 dt { font-size: 11px; font-weight: normal; }
      .register-2048 dd {
        margin: 0;
        color: var(--arcade-accent, #fefe54);
        font-size: 20px;
        font-weight: bold;
      }
      .register-2048 .register-status {
        min-height: 4.6em;
        margin: 8px 0 0;
        padding: 6px 8px;
        border-inline-start: 3px solid var(--arcade-accent, #fefe54);
        background: var(--arcade-bg, #0000a8);
      }
      .register-2048 .register-hint { margin: 8px 0 0; font-size: 12px; }
      @media (forced-colors: active) {
        .register-2048 .register-cell[data-rank] { border-color: CanvasText; }
        .register-2048 .register-cell[data-mark]::after {
          background: none;
          outline: 1px solid CanvasText;
        }
        .register-2048 .register-board:focus-visible, .register-2048 button:focus-visible {
          outline-color: Highlight;
        }
      }
    </style>
    <div class="register-banner"><span>REGISTER / 2048</span><span>16-CELL MEMORY BANK</span></div>
    <div class="register-body">
      <div class="register-field">
        <div class="register-board" tabindex="0" data-arcade-autofocus role="group"
          aria-label="2048 board. Shift with arrows or W A S D.">
          <div class="register-tiles" role="table" aria-label="Number tiles">
            ${Array.from({ length: SIZE }, () => `<div class="register-row" role="row">
              ${'<span class="register-cell" role="cell"></span>'.repeat(SIZE)}
            </div>`).join('')}
          </div>
        </div>
        <div class="register-controls" role="group" aria-label="Shift controls">
          <button type="button" data-shift="left" aria-label="Shift left">←</button>
          <button type="button" data-shift="up" aria-label="Shift up">↑</button>
          <button type="button" data-shift="down" aria-label="Shift down">↓</button>
          <button type="button" data-shift="right" aria-label="Shift right">→</button>
        </div>
      </div>
      <div class="register-diagnostics">
        <dl class="register-data">
          <div><dt>POINTS</dt><dd data-points></dd></div>
          <div><dt>LARGEST</dt><dd data-largest></dd></div>
        </dl>
        <p class="register-status" role="status" aria-atomic="true"></p>
        <p class="register-hint">Join equal tiles to build 2048. Shift with arrows, WASD, a swipe on the board, or the buttons.</p>
      </div>
    </div>`;

  const field = panel.querySelector('.register-board');
  const cells = Array.from(panel.querySelectorAll('.register-cell'));
  const controls = panel.querySelector('.register-controls');
  const buttons = Array.from(controls.querySelectorAll('button'));
  const points = panel.querySelector('[data-points]');
  const largest = panel.querySelector('[data-largest]');
  const status = panel.querySelector('.register-status');
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  let board = Array(SIZE * SIZE).fill(0);
  let score = 0;
  let paused = false;
  let finished = false;
  let swipe;
  let message = 'Ready. Build a 2048 tile before the board locks.';

  function render(newSlot, fused = new Set()) {
    board.forEach((value, i) => {
      const cell = cells[i];
      cell.textContent = value || '';
      cell.setAttribute('aria-label', value || 'Empty');
      if (value) cell.dataset.rank = value >= 256 ? 'high' : value >= 16 ? 'mid' : 'low';
      else delete cell.dataset.rank;
      if (i === newSlot) cell.dataset.mark = 'new';
      else if (fused.has(i)) cell.dataset.mark = 'fused';
      else delete cell.dataset.mark;
    });
    points.textContent = score;
    largest.textContent = Math.max(...board);
  }

  function move(direction) {
    if (paused || finished) return;
    const { next, fused, points: earned, changed } = shift(board, directions[direction]);
    if (!changed) {
      status.textContent = message = `No shift ${direction}. Points: ${score}.`;
      return;
    }

    board = next;
    score += earned;
    const wins = board.includes(TARGET);
    const newSlot = spawn(board);
    const loses = !wins && !hasMoves(board);
    finished = wins || loses;
    render(newSlot, fused);
    if (wins) message = `2048 built. You win with ${score} points!`;
    else if (loses) message = `Board locked. No shifts remain. Final score: ${score}.`;
    else {
      const shiftMessage = earned ? `Shifted ${direction}. Merges +${earned}.` : `Shifted ${direction}.`;
      message = `${shiftMessage} Tile ${board[newSlot]} added. Points: ${score}.`;
    }
    status.textContent = message;
    api.report({ score });
    if (finished) {
      for (const button of buttons) button.setAttribute('aria-disabled', 'true');
      api.sound(wins ? 'win' : 'lose');
      api.finish({ score, won: wins });
    } else {
      api.sound(earned ? 'score' : 'move');
    }
  }

  function clearSwipe() {
    if (!swipe) return;
    const { id } = swipe;
    swipe = undefined;
    if (field.hasPointerCapture(id)) field.releasePointerCapture(id);
  }

  controls.addEventListener('click', event => {
    const button = event.target.closest('button[data-shift]');
    if (button) move(button.dataset.shift);
  }, options);

  panel.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
        event.shiftKey || !(event.target === field || controls.contains(event.target))) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (!Object.hasOwn(keys, key)) return;
    event.preventDefault();
    if (!event.repeat) move(keys[key]);
  }, options);

  field.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' || paused || finished) return;
    if (!event.isPrimary) {
      clearSwipe();
      return;
    }
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    field.setPointerCapture(event.pointerId);
  }, options);

  field.addEventListener('pointerup', event => {
    if (swipe?.id !== event.pointerId) return;
    const x = event.clientX - swipe.x;
    const y = event.clientY - swipe.y;
    clearSwipe();
    if (Math.max(Math.abs(x), Math.abs(y)) < 22) return;
    move(Math.abs(x) >= Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down'));
  }, options);

  for (const type of ['pointercancel', 'lostpointercapture']) {
    field.addEventListener(type, event => {
      if (swipe?.id === event.pointerId) clearSwipe();
    }, options);
  }

  spawn(board);
  spawn(board);
  render();
  status.textContent = message;
  root.append(panel);
  api.report({ score });

  return {
    pause() {
      if (paused || finished) return;
      paused = true;
      clearSwipe();
      for (const button of buttons) button.setAttribute('aria-disabled', 'true');
      status.textContent = 'Paused. Choose Resume to continue.';
    },
    resume() {
      if (!paused || finished) return;
      paused = false;
      for (const button of buttons) button.removeAttribute('aria-disabled');
      status.textContent = message;
    },
    destroy() {
      clearSwipe();
      listeners.abort();
      panel.remove();
    }
  };
}
