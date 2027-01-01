import { createPuzzle } from './sudoku-puzzles.js';

const SIZE = 9;
const DIGITS = Array.from({ length: SIZE }, (_, index) => index + 1);
const COORDINATES = Array.from({ length: SIZE * SIZE }, (_, index) => {
  const row = Math.floor(index / SIZE);
  const column = index % SIZE;
  const box = Math.floor(row / 3) * 3 + Math.floor(column / 3);
  return { row, column, box };
});
const PEERS = COORDINATES.map(({ row, column, box }, index) =>
  COORDINATES.flatMap((other, peer) =>
    index !== peer && (row === other.row || column === other.column || box === other.box)
      ? [peer]
      : []));

const STYLES = `
  .sudoku-terminal {
    --sudoku-box-line: var(--display-panel, #bbb);
    box-sizing: border-box;
    max-width: 430px;
    margin-inline: auto;
    padding: clamp(6px, 2vw, 12px);
    border: 1px solid var(--display-panel, #bbb);
    background: var(--display-bg, #0000a8);
    color: var(--display-fg, #fff);
    font: 14px/1.4 monospace;
  }
  :is([data-display="mac"], [data-display="absurd-city"]) .sudoku-terminal {
    --sudoku-box-line: var(--display-border, #646464);
  }
  .sudoku-terminal .sudoku-readout {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 2px 12px;
    padding: 5px 0;
    border-block: 1px solid var(--display-panel, #bbb);
    font-variant-numeric: tabular-nums;
  }
  .sudoku-terminal .sudoku-readout strong {
    color: var(--display-accent, #fefe54);
  }
  .sudoku-terminal .sudoku-grid {
    display: grid;
    gap: 1px;
    margin-top: 8px;
    border: 3px solid var(--sudoku-box-line);
    background: var(--display-border, #7f7fc7);
  }
  .sudoku-terminal .sudoku-row,
  .sudoku-terminal .sudoku-digits {
    display: grid;
    grid-template-columns: repeat(9, minmax(0, 1fr));
    gap: 1px;
  }
  .sudoku-terminal .sudoku-row:nth-child(3n):not(:last-child) {
    border-bottom: 2px solid var(--sudoku-box-line);
  }
  .sudoku-terminal [role="gridcell"]:nth-child(3n):not(:last-child) {
    border-right: 2px solid var(--sudoku-box-line);
  }
  .sudoku-terminal button {
    padding: 0;
    margin: 0;
    border: 0;
    border-radius: 0;
    text-shadow: none;
    box-shadow: none;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    cursor: pointer;
    font: inherit;
  }
  .sudoku-terminal .sudoku-square {
    position: relative;
    display: grid;
    place-items: center;
    width: 100%;
    min-height: 100%;
    aspect-ratio: 1;
    background: var(--display-recess, #000);
    color: var(--display-fg, #fff);
    font: clamp(14px, 5vw, 22px)/1 monospace;
  }
  .sudoku-terminal [data-peer] .sudoku-square {
    background: var(--display-surface, #00007c);
  }
  .sudoku-terminal [data-clue] .sudoku-square {
    font-weight: bold;
    color: var(--display-accent, #fefe54);
  }
  .sudoku-terminal [aria-selected="true"] .sudoku-square {
    background: var(--display-panel, #bbb);
    color: var(--display-panel-text, #000);
    box-shadow: inset 0 0 0 1px currentColor;
  }
  .sudoku-terminal .sudoku-square:focus-visible,
  .sudoku-terminal .sudoku-pad button:focus-visible {
    outline: 2px dashed currentColor;
    outline-offset: -3px;
  }
  .sudoku-terminal .sudoku-conflict {
    position: absolute;
    inset: 2px 2px auto auto;
    font: bold 11px/1 monospace;
  }
  .sudoku-terminal [data-conflict] .sudoku-number {
    text-decoration: underline;
  }
  .sudoku-terminal .sudoku-notes {
    font: 8px/1 monospace;
    white-space: pre;
  }
  .sudoku-terminal .sudoku-pad {
    display: grid;
    gap: 4px;
    margin-top: 8px;
  }
  .sudoku-terminal .sudoku-digits {
    gap: 3px;
  }
  .sudoku-terminal .sudoku-actions {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 3px;
  }
  .sudoku-terminal .sudoku-pad button {
    min-height: 44px;
    background: var(--display-panel, #bbb);
    color: var(--display-panel-text, #000);
    border: 1px solid;
    border-color: var(--display-bevel-light, #fff) var(--display-bevel-dark, #555)
      var(--display-bevel-dark, #555) var(--display-bevel-light, #fff);
  }
  .sudoku-terminal .sudoku-pad button:is(:active, [aria-pressed="true"]) {
    font-weight: bold;
    background: var(--display-accent, #fefe54);
    color: var(--display-recess, #000);
  }
  .sudoku-terminal .sudoku-pad button[aria-disabled="true"],
  .sudoku-terminal .sudoku-pad[aria-disabled="true"] button {
    border-style: dotted;
    cursor: default;
  }
  .sudoku-terminal .sudoku-help,
  .sudoku-terminal .sudoku-status {
    margin: 6px 0 0;
    font-size: 13px;
  }
  .sudoku-terminal .sudoku-status {
    min-height: 2.8em;
  }
  @media (max-width: 420px) {
    .sudoku-terminal {
      margin-inline: calc(4px - var(--arcade-inset, 4px));
      padding-inline: 4px;
    }
  }
  @media (forced-colors: active) {
    .sudoku-terminal .sudoku-grid,
    .sudoku-terminal .sudoku-row,
    .sudoku-terminal [role="gridcell"] {
      border-color: CanvasText;
    }
    .sudoku-terminal .sudoku-square {
      border: 1px solid GrayText;
    }
    .sudoku-terminal [data-peer] .sudoku-square {
      border-style: dotted;
    }
    .sudoku-terminal [aria-selected="true"] .sudoku-square {
      border: 2px solid Highlight;
    }
  }
`;

export default function mount(root, api) {
  const { givens } = createPuzzle();
  const values = givens.slice();
  const notes = Array(values.length).fill(0);
  const history = [];
  const events = new AbortController();
  const options = { signal: events.signal };
  let selected = values.indexOf(0);
  let pencil = false;
  let paused = false;
  let finished = false;
  let destroyed = false;
  let started = false;
  let activeSince = null;
  let clockId;
  let elapsedMs = 0;
  let message = 'Choose an empty square and enter a digit to start the clock.';

  const frame = document.createElement('section');
  frame.className = 'sudoku-terminal';
  frame.setAttribute('aria-label', 'Sudoku');
  frame.innerHTML = `
    <style>${STYLES}</style>
    <div class="sudoku-readout">
      <strong>NUMBER GRID / 9×9</strong>
      <span role="timer">Elapsed: <b data-seconds>0</b> s</span>
      <span>Empty: <b data-empty></b></span>
    </div>
    <div class="sudoku-grid" role="grid" aria-label="Sudoku board" aria-describedby="sudoku-board-help"></div>
    <div class="sudoku-pad" role="group" aria-label="Sudoku input">
      <div class="sudoku-digits">
        ${DIGITS.map(digit => `<button type="button" data-digit="${digit}">${digit}</button>`).join('')}
      </div>
      <div class="sudoku-actions">
        <button type="button" data-action="pencil" aria-pressed="false">Pencil<span aria-hidden="true">: OFF</span></button>
        <button type="button" data-action="erase">Erase</button>
        <button type="button" data-action="undo">Undo</button>
      </div>
    </div>
    <p class="sudoku-status" role="status"></p>
    <p class="sudoku-help" id="sudoku-board-help">
      Fill each row, column and box with 1–9. Bold digits are fixed; ! marks a duplicate.
      On the grid: arrows move, 1–9 enter, Del or Backspace erases, N toggles pencil, U or Ctrl/⌘+Z undoes.
    </p>
  `;
  const grid = frame.querySelector('.sudoku-grid');
  const pad = frame.querySelector('.sudoku-pad');
  const pencilButton = pad.querySelector('[data-action="pencil"]');
  const undoButton = pad.querySelector('[data-action="undo"]');
  const seconds = frame.querySelector('[data-seconds]');
  const empty = frame.querySelector('[data-empty]');
  const status = frame.querySelector('[role="status"]');
  const rows = DIGITS.map(() => {
    const row = document.createElement('div');
    row.className = 'sudoku-row';
    row.setAttribute('role', 'row');
    grid.append(row);
    return row;
  });
  const squares = COORDINATES.map(({ row, column }, index) => {
    const cell = document.createElement('div');
    cell.setAttribute('role', 'gridcell');
    cell.setAttribute('aria-readonly', String(givens[index] !== 0));
    cell.toggleAttribute('data-clue', !!givens[index]);
    const button = document.createElement('button');
    button.className = 'sudoku-square';
    button.type = 'button';
    button.dataset.square = index;
    button.innerHTML = `
      <span class="sudoku-number" aria-hidden="true"></span>
      <span class="sudoku-notes" aria-hidden="true" hidden></span>
      <span class="sudoku-conflict" aria-hidden="true" hidden>!</span>
    `;
    cell.append(button);
    rows[row].append(cell);
    const [number, marks, conflict] = button.children;
    return { cell, button, number, marks, conflict, label: `Row ${row + 1}, column ${column + 1}` };
  });

  function announce(text) {
    message = text;
    status.textContent = text;
  }

  function renderSelection() {
    squares.forEach(({ button, cell }, index) => {
      const active = index === selected;
      button.tabIndex = active ? 0 : -1;
      button.toggleAttribute('data-arcade-autofocus', active);
      cell.setAttribute('aria-selected', String(active));
      cell.toggleAttribute('data-peer', PEERS[selected].includes(index));
    });
  }

  function renderBoard() {
    let blanks = 0;
    let conflicts = 0;
    squares.forEach(({ cell, button, number, marks, conflict, label }, index) => {
      const value = values[index];
      const duplicate = value !== 0 && PEERS[index].some(peer => values[peer] === value);
      const candidates = DIGITS.filter(digit => notes[index] & (1 << digit));
      const description = value ? `${givens[index] ? 'clue' : 'entry'} ${value}`
        : candidates.length ? `notes ${candidates.join(', ')}` : 'empty';
      button.setAttribute('aria-label', `${label}: ${description}${duplicate ? ', duplicate' : ''}`);
      cell.toggleAttribute('data-conflict', duplicate);
      conflict.hidden = !duplicate;
      number.textContent = value || '';
      number.hidden = !value;
      marks.hidden = !candidates.length;
      if (candidates.length) {
        const positions = DIGITS.map(digit => candidates.includes(digit) ? digit : ' ');
        marks.textContent = [0, 3, 6].map(start => positions.slice(start, start + 3).join('')).join('\n');
      }
      if (!value) blanks++;
      if (duplicate) conflicts++;
    });
    empty.textContent = blanks;
    return { blanks, conflicts };
  }

  function elapsed() {
    return activeSince === null ? elapsedMs : elapsedMs + performance.now() - activeSince;
  }

  function updateClock() {
    seconds.textContent = Math.floor(elapsed() / 1000);
  }

  function startClock() {
    started = true;
    activeSince = performance.now();
    clockId = window.setInterval(updateClock, 200);
  }

  function stopClock() {
    elapsedMs = elapsed();
    activeSince = null;
    window.clearInterval(clockId);
    updateClock();
  }

  function syncControls() {
    const locked = paused || finished;
    grid.setAttribute('aria-disabled', String(paused));
    grid.setAttribute('aria-readonly', String(finished));
    pad.setAttribute('aria-disabled', String(locked));
    undoButton.setAttribute('aria-disabled', String(locked || !history.length));
  }

  function finish() {
    finished = true;
    stopClock();
    const score = Math.max(1, Math.ceil(elapsedMs / 1000));
    seconds.textContent = score;
    announce(`Grid complete in ${score} s.`);
    syncControls();
    const stats = { score, elapsedMs, won: true };
    api.sound('win');
    api.report(stats);
    api.finish(stats);
  }

  function updateBoard(text) {
    const { blanks, conflicts } = renderBoard();
    if (!blanks && !conflicts) {
      finish();
      return;
    }
    announce(conflicts ? `${text} ${conflicts} squares marked with !.` : text);
    syncControls();
    api.sound('move');
  }

  function edit(digit) {
    const { label } = squares[selected];
    if (givens[selected]) {
      announce(`${label} is a fixed clue.`);
      return;
    }
    const oldValue = values[selected];
    const oldNotes = notes[selected];
    if (digit && pencil && oldValue) {
      announce('Erase the entry before adding pencil notes.');
      return;
    }
    const noteEdit = digit && pencil;
    const value = noteEdit ? 0 : digit;
    const marks = noteEdit ? oldNotes ^ (1 << digit) : 0;
    if (oldValue === value && oldNotes === marks) return;

    if (!started) startClock();
    history.push({ index: selected, value: oldValue, marks: oldNotes });
    values[selected] = value;
    notes[selected] = marks;
    const action = noteEdit ? `note ${digit} ${marks & (1 << digit) ? 'added' : 'removed'}`
      : value ? `entered ${value}` : 'erased';
    updateBoard(`${label}: ${action}.`);
  }

  function togglePencil() {
    pencil = !pencil;
    pencilButton.setAttribute('aria-pressed', String(pencil));
    pencilButton.firstElementChild.textContent = pencil ? ': ON' : ': OFF';
    announce(`Pencil mode ${pencil ? 'on' : 'off'}.`);
  }

  function select(index) {
    if (selected === index) return;
    selected = index;
    renderSelection();
  }

  function undo() {
    if (!history.length) return;
    const { index, value, marks } = history.pop();
    values[index] = value;
    notes[index] = marks;
    select(index);
    if (grid.contains(document.activeElement)) squares[index].button.focus();
    updateBoard(`Undid the last edit at ${squares[index].label.toLowerCase()}.`);
  }

  function eventSquare(event) {
    const square = event.target.closest('[data-square]');
    return square ? Number(square.dataset.square) : -1;
  }

  grid.addEventListener('focusin', event => {
    const index = eventSquare(event);
    if (index >= 0) select(index);
  }, options);

  grid.addEventListener('click', event => {
    const index = eventSquare(event);
    if (paused || index < 0) return;
    select(index);
    squares[index].button.focus();
  }, options);

  grid.addEventListener('keydown', event => {
    const index = eventSquare(event);
    if (paused || index < 0 || event.isComposing || event.altKey || event.shiftKey) return;
    const key = event.key.toLowerCase();
    const modified = event.ctrlKey || event.metaKey;
    if (modified && key !== 'z') return;
    const { row, column } = COORDINATES[index];
    let next = index;
    switch (key) {
      case 'arrowup': if (row > 0) next -= SIZE; break;
      case 'arrowdown': if (row < SIZE - 1) next += SIZE; break;
      case 'arrowleft': if (column > 0) next--; break;
      case 'arrowright': if (column < SIZE - 1) next++; break;
    }
    if (key.startsWith('arrow')) {
      event.preventDefault();
      squares[next].button.focus();
      return;
    }
    if (finished) return;
    if (/^[1-9]$/.test(key)) {
      event.preventDefault();
      edit(Number(key));
    } else if (key === 'backspace' || key === 'delete') {
      event.preventDefault();
      edit(0);
    } else if (key === 'n' || key === 'u' || (modified && key === 'z')) {
      event.preventDefault();
      if (event.repeat) return;
      if (key === 'n') togglePencil();
      else undo();
    }
  }, options);

  pad.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (paused || finished || !button) return;
    if (button.dataset.digit) edit(Number(button.dataset.digit));
    else if (button.dataset.action === 'pencil') togglePencil();
    else if (button.dataset.action === 'erase') edit(0);
    else if (button.dataset.action === 'undo') undo();
  }, options);

  renderSelection();
  renderBoard();
  syncControls();
  announce(message);
  root.replaceChildren(frame);

  return {
    pause() {
      if (paused || finished || destroyed) return;
      paused = true;
      stopClock();
      syncControls();
      status.textContent = 'Grid paused.';
    },
    resume() {
      if (!paused || finished || destroyed) return;
      paused = false;
      if (started) startClock();
      syncControls();
      status.textContent = message;
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      window.clearInterval(clockId);
      events.abort();
      frame.remove();
    },
  };
}
