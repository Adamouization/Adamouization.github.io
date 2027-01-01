const SIDE = 4;
const MISMATCH_MS = 1500;

// Each character is one pixel: # is the signal, + is its detail.
const MOTIFS = [
  ['Relay', [
    '..........', '..######..', '.#++++++#.', '.#+#++#+#.', '.#++++++#.',
    '.#++##++#.', '..######..', '...#..#...', '..##..##..', '..........'
  ]],
  ['Spool', [
    '..........', '..######..', '.##++++##.', '.#+#++#+#.', '.#++##++#.',
    '.#+#++#+#.', '.##++++##.', '..##..##..', '..#....#..', '..........'
  ]],
  ['Beacon', [
    '..........', '.+......+.', '..+.##.+..', '...####...', '...#++#...',
    '.+.####.+.', '...####...', '..##..##..', '.########.', '..........'
  ]],
  ['Floppy', [
    '..........', '.#######..', '.#+++++##.', '.#++##++#.', '.#++++++#.',
    '.########.', '.##++++##.', '.##+##+##.', '.########.', '..........'
  ]],
  ['Dish', [
    '..........', '......+#..', '.....+##..', '.#....##..', '.##..##...',
    '..####....', '...###....', '...##.....', '..#####+..', '..........'
  ]],
  ['Crystal', [
    '.....#....', '....##....', '...#+##...', '..#+##+#..', '.#+##+++..',
    '.###+++#..', '..#++##...', '...###....', '....#.....', '..........'
  ]],
  ['Droid', [
    '....#+....', '....#.....', '..######..', '.##++++##.', '.##+#++##.',
    '..######..', '.#..##..#.', '.########.', '..##..##..', '..........'
  ]],
  ['Battery', [
    '....##....', '...####...', '..######..', '..#++++#..', '..#++#.#..',
    '..#+##+#..', '..#.#++#..', '..#++++#..', '..######..', '..........'
  ]]
];

const STYLES = `
  .signal-vault {
    --vault-border: var(--display-border, #7777cc);
    --vault-accent: var(--display-accent, #fefe54);
    box-sizing: border-box;
    max-width: 440px;
    margin-inline: auto;
    padding: clamp(7px, 2vw, 14px);
    border: 1px solid var(--vault-border);
    background: var(--display-bg, #0000a8);
    color: var(--display-fg, #fff);
    font: 14px/1.4 monospace;
  }
  .signal-vault .vault-header {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 3px 10px;
    font-size: 12px;
    letter-spacing: .08em;
  }
  .signal-vault .vault-header strong {
    color: var(--vault-accent);
  }
  .signal-vault .vault-readout {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    column-gap: 10px;
    margin: 6px 0 8px;
    padding: 4px 0;
    border-block: 1px solid var(--vault-border);
    font-variant-numeric: tabular-nums;
  }
  .signal-vault .vault-board {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: clamp(3px, 1vw, 7px);
  }
  .signal-vault .vault-tile {
    display: grid;
    place-items: center;
    align-content: center;
    gap: 3px;
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    min-height: 52px;
    aspect-ratio: 1.13;
    margin: 0;
    padding: 4px 1px;
    border: 2px solid;
    border-color: var(--display-bevel-light, #fff) var(--display-bevel-dark, #555)
      var(--display-bevel-dark, #555) var(--display-bevel-light, #fff);
    border-radius: 0;
    background: var(--display-panel, #bbb);
    color: var(--display-panel-text, #000);
    font: 700 11px/1 monospace;
    text-shadow: none;
    box-shadow: none;
    cursor: pointer;
    touch-action: manipulation;
  }
  .signal-vault .vault-tile:focus-visible {
    outline: 2px dashed currentColor;
    outline-offset: -5px;
  }
  .signal-vault .vault-tile[aria-disabled="true"] {
    cursor: default;
  }
  .signal-vault .vault-tile[data-state="up"],
  .signal-vault .vault-tile[data-state="matched"] {
    border-color: var(--vault-border);
    background: var(--display-recess, #000);
    color: var(--display-fg, #fff);
  }
  .signal-vault .vault-tile[data-state="matched"] {
    border-style: double;
    border-width: 3px;
    border-color: var(--vault-accent);
  }
  .signal-vault .vault-icon {
    display: block;
    width: clamp(21px, 7vw, 40px);
    max-width: 74%;
    aspect-ratio: 1;
    shape-rendering: crispEdges;
  }
  .signal-vault .vault-face {
    display: none;
  }
  .signal-vault .vault-tile[data-state="up"] .vault-face,
  .signal-vault .vault-tile[data-state="matched"] .vault-face {
    display: block;
  }
  .signal-vault .vault-tile:not([data-state="down"]) .vault-back {
    display: none;
  }
  .signal-vault .vault-face rect {
    fill: var(--vault-accent);
  }
  .signal-vault .vault-face rect[opacity] {
    fill: currentColor;
  }
  .signal-vault .vault-tile[data-state="up"] .vault-face {
    animation: vault-reveal 140ms ease-out;
  }
  .signal-vault .vault-status {
    min-height: 2.8em;
    margin: 8px 0 0;
  }
  .signal-vault .vault-help {
    margin: 3px 0 0;
    color: var(--display-muted, #ddd);
    font-size: 12px;
  }
  @keyframes vault-reveal {
    from { transform: scaleX(.25); }
    to { transform: scaleX(1); }
  }
  @media (prefers-reduced-motion: reduce) {
    .signal-vault .vault-tile[data-state="up"] .vault-face { animation: none; }
  }
  @media (forced-colors: active) {
    .signal-vault .vault-face rect { fill: currentColor; }
    .signal-vault .vault-tile[data-state="up"] { border-style: dashed; }
    .signal-vault .vault-tile[data-state="matched"] { border-color: Highlight; }
    .signal-vault .vault-tile:focus-visible { outline-color: Highlight; }
  }
`;

function shuffleDeck() {
  const deck = MOTIFS.concat(MOTIFS);
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  return deck;
}

function tileLabel(index) {
  return `${'ABCD'[Math.floor(index / SIDE)]}${index % SIDE + 1}`;
}

function pixelArt(rows) {
  return rows.map((row, y) => Array.from(row, (pixel, x) => {
    if (pixel === '.') return '';
    const shade = pixel === '+' ? ' opacity=".58"' : '';
    return `<rect x="${x}" y="${y}" width="1" height="1"${shade}/>`;
  }).join('')).join('');
}

function tileMarkup([, pixels], index) {
  return `<button type="button" class="vault-tile" data-index="${index}"
    ${index === 0 ? 'data-arcade-autofocus' : ''} tabindex="${index === 0 ? 0 : -1}">
    <svg class="vault-icon vault-back" viewBox="0 0 10 10" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M1 1h8v1H1zm0 7h8v1H1zm0-6h1v6H1zm7 0h1v6H8zM4 3h3v2H6V4H4zm1 2h1v1H5zm0 2h1v1H5z"/>
    </svg>
    <svg class="vault-icon vault-face" viewBox="0 0 10 10" aria-hidden="true" focusable="false">${pixelArt(pixels)}</svg>
    <span aria-hidden="true"></span>
  </button>`;
}

export default function mount(root, api) {
  const deck = shuffleDeck();
  const game = document.createElement('section');
  game.className = 'signal-vault';
  game.setAttribute('aria-label', 'Signal Vault');
  game.innerHTML = `
    <style>${STYLES}</style>
    <div class="vault-header"><strong>SIGNAL VAULT</strong><span>ARCHIVE / 04</span></div>
    <div class="vault-readout">
      <span>Moves: <b data-moves>0</b></span>
      <span>Pairs: <b data-pairs>0</b> / ${MOTIFS.length}</span>
    </div>
    <div class="vault-board" role="group" aria-label="4 by 4 tile board">${deck.map(tileMarkup).join('')}</div>
    <p class="vault-status" role="status"></p>
    <p class="vault-help">Tap a tile, or use arrows and Enter / Space. Two flips count as one move.</p>`;
  root.replaceChildren(game);

  const board = game.querySelector('.vault-board');
  const buttons = [...board.querySelectorAll('button')];
  const labels = buttons.map(button => button.querySelector('span'));
  const moveCount = game.querySelector('[data-moves]');
  const pairCount = game.querySelector('[data-pairs]');
  const status = game.querySelector('.vault-status');
  const matched = new Set();
  let first = null;
  let second = null;
  let moves = 0;
  let focusIndex = 0;
  let paused = false;
  let won = false;
  let timer = null;
  let deadline = 0;
  let remaining = 0;
  let message = 'Find eight pairs to unlock the archive.';

  function render() {
    buttons.forEach((button, index) => {
      const locked = matched.has(index);
      const exposed = !paused && (index === first || index === second);
      const coordinate = tileLabel(index);
      const name = deck[index][0];
      button.dataset.state = locked ? 'matched' : exposed ? 'up' : 'down';
      button.setAttribute('aria-label', `${coordinate}: ${locked ? `${name}, matched` : exposed ? name : 'face down'}`);
      button.setAttribute('aria-disabled', String(paused || locked || exposed || second !== null || won));
      labels[index].textContent = locked || exposed ? name : coordinate;
    });
    moveCount.textContent = moves;
    pairCount.textContent = matched.size / 2;
    const nextStatus = paused ? 'Paused. Resume to keep matching.' : message;
    if (status.textContent !== nextStatus) status.textContent = nextStatus;
  }

  function scheduleMismatch(delay) {
    deadline = performance.now() + delay;
    timer = window.setTimeout(() => {
      timer = null;
      first = null;
      second = null;
      render();
    }, delay);
  }

  function setFocus(index) {
    buttons[focusIndex].tabIndex = -1;
    focusIndex = index;
    buttons[index].tabIndex = 0;
  }

  function flip(index) {
    if (paused || won || matched.has(index) || first === index || second !== null) return;

    const [name] = deck[index];
    if (first === null) {
      first = index;
      message = `${tileLabel(index)}: ${name}. Reveal another tile.`;
      render();
      api.sound('move');
      return;
    }

    moves += 1;
    if (deck[index] === deck[first]) {
      matched.add(first);
      matched.add(index);
      first = null;
      won = matched.size === deck.length;
      message = won ? `Vault unlocked! All eight pairs found in ${moves} moves.` : `${name} pair secured.`;
      api.sound(won ? 'win' : 'score');
    } else {
      second = index;
      message = `No match: ${deck[first][0]} and ${name}.`;
      scheduleMismatch(MISMATCH_MS);
      api.sound('hit');
    }
    render();
    api.report({ score: moves });
    if (won) api.finish({ score: moves, won: true });
  }

  function onClick(event) {
    const tile = event.target.closest('.vault-tile');
    if (!tile || paused || won) return;
    const index = Number(tile.dataset.index);
    setFocus(index);
    flip(index);
  }

  function onFocus(event) {
    const tile = event.target.closest('.vault-tile');
    if (tile) setFocus(Number(tile.dataset.index));
  }

  function onKey(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
    const row = Math.floor(focusIndex / SIDE);
    const column = focusIndex % SIDE;
    let next = focusIndex;
    switch (event.key) {
      case 'ArrowUp': if (row > 0) next -= SIDE; break;
      case 'ArrowDown': if (row < SIDE - 1) next += SIDE; break;
      case 'ArrowLeft': if (column > 0) next -= 1; break;
      case 'ArrowRight': if (column < SIDE - 1) next += 1; break;
      case 'Enter':
      case ' ':
        if (event.repeat || paused || won) event.preventDefault();
        return;
      default: return;
    }
    event.preventDefault();
    if (!paused && !won) buttons[next].focus();
  }

  board.addEventListener('click', onClick);
  board.addEventListener('focusin', onFocus);
  board.addEventListener('keydown', onKey);
  render();
  api.report({ score: 0 });

  return {
    pause() {
      if (paused || won) return;
      paused = true;
      if (timer !== null) {
        remaining = Math.max(0, deadline - performance.now());
        window.clearTimeout(timer);
        timer = null;
      }
      render();
    },
    resume() {
      if (!paused) return;
      paused = false;
      if (second !== null) scheduleMismatch(remaining);
      render();
    },
    destroy() {
      window.clearTimeout(timer);
      board.removeEventListener('click', onClick);
      board.removeEventListener('focusin', onFocus);
      board.removeEventListener('keydown', onKey);
      game.remove();
    }
  };
}
