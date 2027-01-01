const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const RANK_NAMES = { 1: 'Ace', 11: 'Jack', 12: 'Queen', 13: 'King' };
const SUITS = [
  { name: 'Clubs', ink: 'dark', path: 'M5 1h2v1h1v3h2v1h1v3H8V8H7v2h1v1H4v-1h1V8H4v1H1V6h1V5h2V2h1z' },
  { name: 'Diamonds', ink: 'warm', path: 'M5 0h2v2h2v2h2v4H9v2H7v2H5v-2H3V8H1V4h2V2h2z' },
  { name: 'Spades', ink: 'dark', path: 'M5 0h2v2h2v2h2v4h-1v1H8V8H7v2h1v1H4v-1h1V8H4v1H2V8H1V4h2V2h2z' },
  { name: 'Hearts', ink: 'warm', path: 'M2 1h3v1h2V1h3v1h1v5H9v2H7v2H5V9H3V7H1V2h1z' },
];

const STYLES = `
  .klondike {
    --sol-face: var(--display-panel, #bbb);
    --sol-ink: var(--display-panel-text, #000);
    --sol-warm: #891732;
    --sol-edge: var(--display-border, #7f7fc7);
    --sol-surface: var(--display-surface, #00007c);
    --sol-accent: var(--display-accent, #fefe54);
    --sol-fg: var(--display-fg, #fff);
    box-sizing: border-box;
    container-type: inline-size;
    width: 100%;
    max-width: 660px;
    margin-inline: auto;
    padding: clamp(4px, 1.5vw, 12px);
    border: 1px solid var(--sol-edge);
    background: var(--display-bg, #0000a8);
    color: var(--sol-fg);
    font: 13px/1.4 monospace;
    text-shadow: none;
  }
  [data-display]:not([data-display="dos"]) .klondike {
    --sol-warm: var(--sol-ink);
  }
  .klondike .klondike-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 12px;
    padding: 4px 6px;
    border: 1px solid var(--sol-edge);
    background: var(--sol-face);
    color: var(--sol-ink);
    font-variant-numeric: tabular-nums;
  }
  .klondike .klondike-bar strong {
    margin-inline-end: auto;
    letter-spacing: .04em;
  }
  .klondike .klondike-status {
    min-height: 2.8em;
    margin: 6px 0;
    color: var(--sol-accent);
    overflow-wrap: anywhere;
  }
  .klondike .klondike-board {
    --fan: clamp(24px, 5cqi, 32px);
    --card-height: clamp(44px, 19cqi, 112px);
    padding: 4px;
    border: 1px solid var(--sol-edge);
    background: var(--sol-surface);
  }
  .klondike .klondike-row {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: clamp(2px, 1cqi, 7px);
  }
  .klondike .klondike-tableau {
    margin-top: 7px;
    padding-top: 4px;
    border-top: 1px dashed var(--sol-edge);
  }
  .klondike .klondike-column {
    min-width: 0;
    text-align: center;
  }
  .klondike .klondike-label {
    display: block;
    min-height: 1.5em;
    font-size: clamp(10px, 2.8cqi, 13px);
    letter-spacing: .02em;
  }
  .klondike button {
    box-sizing: border-box;
    margin: 0;
    border-radius: 0;
    box-shadow: none;
    color: inherit;
    text-shadow: none;
    cursor: pointer;
    touch-action: manipulation;
  }
  .klondike .klondike-card {
    position: relative;
    display: flex;
    width: 100%;
    height: var(--card-height);
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 1px solid var(--sol-edge);
    background: var(--sol-surface);
    font: bold clamp(11px, 4cqi, 21px)/1 monospace;
  }
  .klondike .klondike-card[data-face] {
    border-color: var(--display-bevel-light, #fff) var(--display-bevel-dark, #555)
      var(--display-bevel-dark, #555) var(--display-bevel-light, #fff);
    background: var(--sol-face);
    color: var(--sol-ink);
  }
  .klondike .klondike-card[data-face="warm"] {
    color: var(--sol-warm);
  }
  .klondike .klondike-card[data-back] {
    background: repeating-linear-gradient(135deg, var(--sol-surface) 0 4px, var(--sol-edge) 4px 5px);
    color: var(--sol-fg);
  }
  .klondike .klondike-tableau .klondike-card + .klondike-card {
    margin-top: calc(var(--fan) - var(--card-height));
  }
  .klondike .klondike-tableau [data-back] + .klondike-card {
    margin-top: calc(-1 * var(--card-height) + clamp(5px, 1.8cqi, 10px));
  }
  .klondike .klondike-legend {
    position: absolute;
    inset: 3px 1px auto;
    display: flex;
    height: 16px;
    align-items: center;
    justify-content: center;
    gap: 1px;
  }
  .klondike .klondike-legend svg {
    width: .8em;
    height: .8em;
    flex-shrink: 0;
  }
  .klondike .klondike-pip {
    width: 54%;
    max-width: 36px;
    height: auto;
    opacity: .8;
  }
  .klondike [data-face] .klondike-pip {
    margin-top: 14px;
  }
  .klondike .klondike-foundation-mark {
    position: absolute;
    bottom: 2px;
    left: 0;
    width: 100%;
    font-size: 9px;
  }
  .klondike .klondike-stock-count {
    background: var(--sol-surface);
    padding: 2px 3px;
    border: 1px solid var(--sol-edge);
  }
  .klondike .klondike-commands {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-top: 7px;
  }
  .klondike .klondike-command {
    min-height: 44px;
    padding: 4px 8px;
    border: 1px solid var(--sol-edge);
    background: var(--sol-face);
    color: var(--sol-ink);
    font: inherit;
  }
  .klondike .klondike-command[aria-disabled="true"] {
    border-style: dashed;
    background: var(--sol-surface);
    color: var(--sol-fg);
    cursor: default;
  }
  .klondike .klondike-card[data-selected] {
    outline: 3px solid var(--sol-accent);
    outline-offset: -4px;
    box-shadow: inset 0 0 0 5px var(--sol-ink);
  }
  .klondike button:focus-visible {
    outline: 2px dashed var(--sol-accent);
    outline-offset: -3px;
    box-shadow: inset 0 0 0 4px var(--sol-surface);
  }
  .klondike button[data-selected]:focus-visible {
    outline-style: dashed;
  }
  .klondike .klondike-help {
    margin: 7px 0 0;
    overflow-wrap: anywhere;
  }
  @media (forced-colors: active) {
    .klondike .klondike-card[data-selected],
    .klondike button:focus-visible {
      outline-color: Highlight;
    }
  }
`;

function deal() {
  const stock = SUITS.flatMap((_, suit) => RANKS.slice(1).map((_, index) => ({ suit, rank: index + 1 })));
  for (let index = stock.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [stock[index], stock[swap]] = [stock[swap], stock[index]];
  }
  const tableau = Array.from({ length: 7 }, () => []);
  // Deal one row at a time, starting each new row one column farther right.
  for (let row = 0; row < tableau.length; row++) {
    for (let column = row; column < tableau.length; column++) tableau[column].push(stock.pop());
  }
  return {
    stock,
    waste: [],
    tableau,
    hidden: tableau.map((pile) => pile.length - 1),
    foundation: SUITS.map(() => []),
  };
}

function snapshot(state) {
  return {
    stock: state.stock.slice(),
    waste: state.waste.slice(),
    tableau: state.tableau.map(pile => pile.slice()),
    hidden: state.hidden.slice(),
    foundation: state.foundation.map(pile => pile.slice()),
  };
}

function suitArt(suit, className = '') {
  return `<svg class="${className}" viewBox="0 0 12 12" fill="currentColor"
    shape-rendering="crispEdges" aria-hidden="true"><path d="${suit.path}"/></svg>`;
}

function cardName(card) {
  return `${RANK_NAMES[card.rank] || card.rank} of ${SUITS[card.suit].name}`;
}

export default function mount(root, api) {
  const frame = document.createElement('section');
  frame.className = 'klondike';
  frame.setAttribute('aria-label', 'Klondike Solitaire');
  frame.innerHTML = `
    <style>${STYLES}</style>
    <div class="klondike-bar">
      <strong>KLONDIKE / DRAW ONE</strong>
      <span>Filed <b data-filed>0</b>/52</span>
      <span>Moves <b data-moves>0</b></span>
    </div>
    <p class="klondike-status" role="status"></p>
    <div class="klondike-board" role="group" aria-label="Card table">
      <div class="klondike-row" role="group" aria-label="Stock, waste, and foundations"></div>
      <div class="klondike-row klondike-tableau" role="group" aria-label="Tableau columns"></div>
    </div>
    <div class="klondike-commands">
      <button class="klondike-command" type="button" data-undo>Undo [U]</button>
      <button class="klondike-command" type="button" data-clear>Clear selection [C]</button>
    </div>
    <p class="klondike-help">File each suit from Ace to King. Build columns down in alternating colors
      (Hearts/Diamonds and Clubs/Spades);
      empty columns take Kings. Tap a face-up card, then its destination. Use the stock to draw or recycle.
      On the table, use arrows to navigate and Enter or Space to act.</p>
  `;
  root.replaceChildren(frame);

  const board = frame.querySelector('.klondike-board');
  const [reserve, tableau] = board.children;
  const status = frame.querySelector('[role="status"]');
  const filed = frame.querySelector('[data-filed]');
  const count = frame.querySelector('[data-moves]');
  const undoButton = frame.querySelector('[data-undo]');
  const clearButton = frame.querySelector('[data-clear]');
  const events = new AbortController();
  const options = { signal: events.signal };
  const history = [];
  let state = deal();
  let selection = null;
  let paused = false;
  let won = false;
  let message = 'Choose a face-up card, or draw from the stock.';
  let cursor = { pile: 'stock', column: 0, depth: 0 };
  let rows = [];

  function announce(text) {
    message = text;
    status.textContent = text;
  }

  function pileAt(position) {
    if (position.pile === 'foundation') return state.foundation[position.column - 3];
    if (position.pile === 'tableau') return state.tableau[position.column];
    return state[position.pile];
  }

  function makeCard(position, label, card, blank) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'klondike-card';
    button.setAttribute('aria-label', label);
    button.dataset.pile = position.pile;
    button.dataset.column = position.column;
    button.dataset.depth = position.depth;
    button.tabIndex = -1;
    if (card) {
      const suit = SUITS[card.suit];
      button.dataset.face = suit.ink;
      button.innerHTML = `<span class="klondike-legend" aria-hidden="true">${RANKS[card.rank]}
        ${suitArt(suit)}</span>${suitArt(suit, 'klondike-pip')}`;
    } else {
      button.innerHTML = blank;
    }
    return button;
  }

  function makeColumn(label, cards) {
    const column = document.createElement('div');
    column.className = 'klondike-column';
    const caption = document.createElement('span');
    caption.className = 'klondike-label';
    caption.setAttribute('aria-hidden', 'true');
    caption.textContent = label;
    column.append(caption, ...cards);
    return column;
  }

  function positionOf(button) {
    return { pile: button.dataset.pile, column: Number(button.dataset.column), depth: Number(button.dataset.depth) };
  }

  function buttonAt(position) {
    const row = rows[position.pile === 'tableau' ? 1 : 0][position.column];
    if (!row?.length) return null;
    const index = position.pile === 'tableau' ? position.depth - state.hidden[position.column] : 0;
    return row[Math.max(0, Math.min(index, row.length - 1))];
  }

  function setCursor(button, focus = false) {
    const previous = board.querySelector('[data-arcade-autofocus]');
    if (previous !== button) {
      if (previous) {
        previous.tabIndex = -1;
        delete previous.dataset.arcadeAutofocus;
      }
      button.tabIndex = 0;
      button.dataset.arcadeAutofocus = '';
    }
    cursor = positionOf(button);
    if (focus) button.focus();
  }

  function syncSelection() {
    board.querySelectorAll('[data-selected]').forEach(button => delete button.dataset.selected);
    board.querySelectorAll('[aria-pressed]').forEach(button => button.setAttribute('aria-pressed', 'false'));
    if (selection) {
      const index = selection.pile === 'tableau' ? 1 : 0;
      const source = buttonAt(selection);
      rows[index][selection.column]
        .filter(button => Number(button.dataset.depth) >= selection.depth)
        .forEach(button => { button.dataset.selected = ''; });
      source.setAttribute('aria-pressed', 'true');
    }
    clearButton.setAttribute('aria-disabled', String(!selection || paused || won));
  }

  function syncControls() {
    board.setAttribute('aria-disabled', String(paused || won));
    undoButton.setAttribute('aria-disabled', String(!history.length || paused || won));
    syncSelection();
  }

  function render(focusPosition, restoreFocus = board.contains(document.activeElement)) {
    const stock = state.stock.length;
    const stockLabel = stock ? `Stock: draw one, ${stock} remaining`
      : state.waste.length ? 'Stock: recycle waste' : 'Stock: empty';
    const stockButton = makeCard({ pile: 'stock', column: 0, depth: 0 }, stockLabel, null,
      `<span class="klondike-stock-count" aria-hidden="true">${stock || (state.waste.length ? '↺' : '·')}</span>`);
    if (stock) stockButton.dataset.back = '';

    const waste = state.waste.at(-1);
    const wasteButton = makeCard({ pile: 'waste', column: 1, depth: 0 },
      waste ? `Waste: ${cardName(waste)}, ${state.waste.length} in pile` : 'Waste: empty',
      waste, '<span aria-hidden="true">·</span>');
    const foundations = SUITS.map((suit, index) => {
      const card = state.foundation[index].at(-1);
      return makeCard({ pile: 'foundation', column: index + 3, depth: 0 },
        `${suit.name} foundation: ${card ? cardName(card) : 'empty, starts with Ace'}`, card,
        `${suitArt(suit, 'klondike-pip')}<span class="klondike-foundation-mark" aria-hidden="true">A</span>`);
    });
    reserve.replaceChildren(makeColumn('Stock', [stockButton]), makeColumn('Waste', [wasteButton]),
      document.createElement('span'), ...foundations.map(button => makeColumn('Home', [button])));

    const columns = state.tableau.map((pile, column) => {
      const label = `Column ${column + 1}`;
      const hidden = state.hidden[column];
      if (!pile.length) {
        const blank = makeCard({ pile: 'tableau', column, depth: 0 }, `${label}: empty, takes a King`,
          null, '<span aria-hidden="true">K</span>');
        return { buttons: [blank], element: makeColumn(column + 1, [blank]) };
      }
      const backs = Array.from({ length: hidden }, () => {
        const back = document.createElement('div');
        back.className = 'klondike-card';
        back.dataset.back = '';
        back.setAttribute('aria-hidden', 'true');
        return back;
      });
      const buttons = pile.slice(hidden).map((card, index) => {
        const depth = hidden + index;
        const length = pile.length - depth;
        const description = `${label}: ${cardName(card)}${length > 1 ? `, stack of ${length}` : ''}`;
        return makeCard({ pile: 'tableau', column, depth },
          hidden && !index ? `${description}, ${hidden} face down below` : description, card);
      });
      return { buttons, element: makeColumn(column + 1, [...backs, ...buttons]) };
    });
    tableau.replaceChildren(...columns.map(column => column.element));
    rows = [[[stockButton], [wasteButton], [], ...foundations.map(button => [button])],
      columns.map(column => column.buttons)];
    board.querySelectorAll('[data-face]').forEach(button => button.setAttribute('aria-pressed', 'false'));
    setCursor(buttonAt(focusPosition || cursor) || stockButton, restoreFocus);
    filed.textContent = state.foundation.reduce((total, pile) => total + pile.length, 0);
    count.textContent = history.length;
    syncControls();
  }

  function commit(action, focusPosition) {
    history.push(snapshot(state));
    const text = action();
    selection = null;
    const score = history.length;
    won = state.foundation.every(pile => pile.length === 13);
    announce(won ? `All four suits filed. Deal cleared in ${score} moves!` : text);
    render(focusPosition);
    api.sound(won ? 'win' : 'move');
    if (won) api.finish({ score, won: true });
    else api.report({ score });
  }

  function draw() {
    if (state.stock.length) {
      commit(() => {
        const card = state.stock.pop();
        state.waste.push(card);
        return `Drew ${cardName(card)}.`;
      });
    } else if (state.waste.length) {
      commit(() => {
        state.stock = state.waste.reverse();
        state.waste = [];
        return 'Waste returned to stock in draw order.';
      });
    } else {
      announce('Stock and waste are empty.');
    }
  }

  function clearSelection() {
    if (paused || won || !selection) return;
    selection = null;
    syncSelection();
    announce('Selection cleared.');
  }

  function undo() {
    if (paused || won || !history.length) return;
    state = history.pop();
    selection = null;
    announce('Last move undone.');
    render();
    api.sound('move');
    api.report({ score: history.length });
  }

  function playCard(destination) {
    if (destination.pile === 'stock') {
      draw();
      return;
    }
    const target = pileAt(destination);
    if (!selection) {
      const card = destination.pile === 'tableau' ? target[destination.depth] : target.at(-1);
      if (!card) {
        announce('Choose a face-up card first.');
        return;
      }
      selection = destination;
      syncSelection();
      const length = destination.pile === 'tableau' ? target.length - destination.depth : 1;
      announce(`${cardName(card)}${length > 1 ? ` and ${length - 1} below` : ''} selected. Choose a destination.`);
      return;
    }
    if (selection.pile === destination.pile && selection.column === destination.column) {
      clearSelection();
      return;
    }

    const source = pileAt(selection);
    const start = selection.pile === 'tableau' ? selection.depth : source.length - 1;
    const card = source[start];
    const top = target.at(-1);
    const size = source.length - start;
    if (destination.pile === 'foundation') {
      if (size !== 1 || card.suit !== destination.column - 3 || card.rank !== (top?.rank || 0) + 1) {
        announce('A foundation takes one card at a time: its own suit, Ace up to King.');
        return;
      }
    } else if (destination.pile === 'tableau') {
      if (!top && card.rank !== 13) {
        announce('Only a King can start an empty column.');
        return;
      }
      if (top && (top.rank !== card.rank + 1 || SUITS[top.suit].ink === SUITS[card.suit].ink)) {
        announce('Choose a column ending one rank higher and in the opposite color.');
        return;
      }
    } else {
      announce('The waste only takes cards from the stock.');
      return;
    }

    const targetName = destination.pile === 'foundation'
      ? `${SUITS[card.suit].name} foundation` : `column ${destination.column + 1}`;
    const focusPosition = { ...destination, depth: target.length };
    commit(() => {
      target.push(...source.splice(start));
      let text = `${cardName(card)}${size > 1 ? ` and ${size - 1} below` : ''} moved to ${targetName}.`;
      if (selection.pile === 'tableau') {
        const column = selection.column;
        if (source.length && source.length === state.hidden[column]) {
          state.hidden[column]--;
          text += ` Exposed ${cardName(source.at(-1))}.`;
        }
      }
      return text;
    }, focusPosition);
  }

  board.addEventListener('focusin', event => {
    const button = event.target.closest('button[data-pile]');
    if (button) setCursor(button);
  }, options);
  board.addEventListener('click', event => {
    const button = event.target.closest('button[data-pile]');
    if (!button || paused || won) return;
    setCursor(button);
    playCard(positionOf(button));
  }, options);
  board.addEventListener('keydown', event => {
    const button = event.target.closest('button[data-pile]');
    if (!button || paused || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      return;
    }
    const { pile, column } = positionOf(button);
    const row = pile === 'tableau' ? 1 : 0;
    const index = rows[row][column].indexOf(button);
    let target;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowRight': {
        const step = event.key === 'ArrowRight' ? 1 : -1;
        let next = column + step;
        if (row === 0 && next === 2) next += step;
        const buttons = rows[row][next];
        if (buttons) target = buttons[Math.min(index, buttons.length - 1)];
        break;
      }
      case 'ArrowUp':
        target = rows[row][column][index - 1];
        if (!target && row === 1) target = rows[0][column === 2 ? 1 : column][0];
        break;
      case 'ArrowDown':
        target = row === 0 ? rows[1][column][0] : rows[row][column][index + 1];
        break;
      default:
        return;
    }
    event.preventDefault();
    if (target) setCursor(target, true);
  }, options);
  frame.addEventListener('keydown', event => {
    if (paused || won || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const key = event.key.toLowerCase();
    if (key === 'u' || key === 'c') {
      event.preventDefault();
      if (!event.repeat) {
        if (key === 'u') undo();
        else clearSelection();
      }
    }
  }, options);
  undoButton.addEventListener('click', undo, options);
  clearButton.addEventListener('click', clearSelection, options);

  announce(message);
  render();
  api.report({ score: 0 });
  return {
    pause() {
      if (paused || won || events.signal.aborted) return;
      paused = true;
      syncControls();
      status.textContent = 'Deal paused.';
    },
    resume() {
      if (!paused || won || events.signal.aborted) return;
      paused = false;
      syncControls();
      status.textContent = message;
    },
    destroy() {
      events.abort();
      history.length = 0;
      frame.remove();
    },
  };
}
