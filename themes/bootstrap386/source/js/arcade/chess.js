// Positive pieces are White; negative pieces are Black. Square zero is a8.
const WHITE = 1;
const BLACK = -1;
const [PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING] = [1, 2, 3, 4, 5, 6];
const NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const NOTATION = ['', '', 'N', 'B', 'R', 'Q', 'K'];
const FILES = 'abcdefgh';
const PROMOTIONS = [QUEEN, ROOK, BISHOP, KNIGHT];
const KNIGHT_STEPS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const DIAGONALS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const STRAIGHTS = [[-1, 0], [0, -1], [0, 1], [1, 0]];
const DIRECTIONS = [...DIAGONALS, ...STRAIGHTS];
const SQUARES = Array.from({ length: 64 }, (_, index) => index);
const CASTLES = [
  { side: WHITE, from: 60, to: 62, rook: 63, cross: 61, empty: [61, 62], right: 1 },
  { side: WHITE, from: 60, to: 58, rook: 56, cross: 59, empty: [57, 58, 59], right: 2 },
  { side: BLACK, from: 4, to: 6, rook: 7, cross: 5, empty: [5, 6], right: 4 },
  { side: BLACK, from: 4, to: 2, rook: 0, cross: 3, empty: [1, 2, 3], right: 8 }
];
const RIGHTS_LOST = { 60: 3, 63: 1, 56: 2, 4: 12, 7: 4, 0: 8 };
const VALUES = [0, 100, 320, 335, 510, 950, 0];

function offset(square, rowStep, fileStep) {
  const row = (square >> 3) + rowStep;
  const file = (square & 7) + fileStep;
  return row >= 0 && row < 8 && file >= 0 && file < 8 ? row * 8 + file : -1;
}

function jumps(steps) {
  return SQUARES.map(square => steps.map(([row, file]) => offset(square, row, file))
    .filter(target => target !== -1));
}

const KNIGHT_TARGETS = jumps(KNIGHT_STEPS);
const KING_TARGETS = jumps(DIRECTIONS);
const RAYS = SQUARES.map(square => DIRECTIONS.map(([row, file]) => {
  const ray = [];
  for (let target = offset(square, row, file); target !== -1; target = offset(target, row, file)) {
    ray.push(target);
  }
  return ray;
}));
const PAWN_TARGETS = {
  [WHITE]: jumps([[-1, -1], [-1, 1]]),
  [BLACK]: jumps([[1, -1], [1, 1]])
};

function initialPosition() {
  const back = [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK];
  const board = new Int8Array(64);
  board.set(back.map(piece => -piece), 0);
  board.fill(-PAWN, 8, 16);
  board.fill(PAWN, 48, 56);
  board.set(back, 56);
  return { board, side: WHITE, kings: [4, 60], rights: 15, ep: -1, halfmoves: 0 };
}

function attacked(board, square, attacker) {
  for (const from of PAWN_TARGETS[-attacker][square]) {
    if (board[from] === attacker * PAWN) return true;
  }
  for (const from of KNIGHT_TARGETS[square]) {
    if (board[from] === attacker * KNIGHT) return true;
  }
  for (const from of KING_TARGETS[square]) {
    if (board[from] === attacker * KING) return true;
  }
  for (const [index, ray] of RAYS[square].entries()) {
    const slider = attacker * (index < DIAGONALS.length ? BISHOP : ROOK);
    for (const from of ray) {
      const piece = board[from];
      if (!piece) continue;
      if (piece === slider || piece === attacker * QUEEN) return true;
      break;
    }
  }
  return false;
}

function kingSquare(position, side = position.side) {
  return position.kings[side === WHITE ? 1 : 0];
}

function inCheck(position) {
  return attacked(position.board, kingSquare(position), -position.side);
}

function playMove(position, move) {
  const { from, to, promotion, enPassant, castle } = move;
  const { side } = position;
  const board = position.board.slice();
  const kings = position.kings.slice();
  const piece = board[from];
  const resetsClock = Math.abs(piece) === PAWN || board[to] !== 0;
  board[from] = 0;
  board[to] = promotion ? promotion * side : piece;
  if (enPassant) board[to + 8 * side] = 0;
  if (castle) {
    board[castle.cross] = board[castle.rook];
    board[castle.rook] = 0;
  }
  if (Math.abs(piece) === KING) kings[side === WHITE ? 1 : 0] = to;
  return {
    board, side: -side, kings,
    rights: position.rights & ~(RIGHTS_LOST[from] | RIGHTS_LOST[to]),
    ep: Math.abs(piece) === PAWN && Math.abs(to - from) === 16 ? (from + to) / 2 : -1,
    halfmoves: resetsClock ? 0 : position.halfmoves + 1
  };
}

function pawnMoves(position, from, moves) {
  const { board, side, ep } = position;
  const advance = (to, enPassant = false) => {
    if (to < 8 || to >= 56) {
      for (const promotion of PROMOTIONS) moves.push({ from, to, promotion });
    } else {
      moves.push({ from, to, enPassant });
    }
  };
  const front = from - 8 * side;
  if (board[front] === 0) {
    advance(front);
    const homeRow = side === WHITE ? 6 : 1;
    const double = front - 8 * side;
    if ((from >> 3) === homeRow && board[double] === 0) moves.push({ from, to: double });
  }
  for (const to of PAWN_TARGETS[side][from]) {
    const capture = board[to] * side < 0 && Math.abs(board[to]) !== KING;
    const enPassant = to === ep && board[to + 8 * side] === -side * PAWN;
    if (capture || enPassant) advance(to, enPassant);
  }
}

function castleMoves(position, from, moves) {
  const { board, side, rights } = position;
  for (const castle of CASTLES) {
    if (castle.from !== from || castle.side !== side || !(rights & castle.right)) continue;
    if (board[castle.rook] !== side * ROOK || castle.empty.some(square => board[square])) continue;
    if (attacked(board, from, -side)) continue;
    const crossing = playMove(position, { from, to: castle.cross });
    if (!attacked(crossing.board, castle.cross, -side)) moves.push({ from, to: castle.to, castle });
  }
}

function movesFor(position, from) {
  const { board, side } = position;
  const piece = Math.abs(board[from]);
  const moves = [];
  switch (piece) {
    case PAWN:
      pawnMoves(position, from, moves);
      break;
    case KING:
    case KNIGHT:
      if (piece === KING) castleMoves(position, from, moves);
      for (const to of (piece === KING ? KING_TARGETS : KNIGHT_TARGETS)[from]) {
        if (board[to] * side <= 0 && Math.abs(board[to]) !== KING) moves.push({ from, to });
      }
      break;
    default: {
      const start = piece === ROOK ? DIAGONALS.length : 0;
      const end = piece === BISHOP ? DIAGONALS.length : DIRECTIONS.length;
      for (let index = start; index < end; index++) {
        for (const to of RAYS[from][index]) {
          if (board[to] * side <= 0 && Math.abs(board[to]) !== KING) moves.push({ from, to });
          if (board[to]) break;
        }
      }
    }
  }
  return moves;
}

function legalMoves(position) {
  const { board, side } = position;
  const moves = [];
  for (const from of SQUARES) {
    if (board[from] * side <= 0) continue;
    for (const move of movesFor(position, from)) {
      const next = playMove(position, move);
      if (!attacked(next.board, kingSquare(next, side), -side)) moves.push(move);
    }
  }
  return moves;
}

function positionKey(position, moves) {
  // An en passant target affects repetition only when the capture is legal.
  const ep = position.ep !== -1 && moves.some(move => move.enPassant) ? position.ep : -1;
  return `${position.board.join(',')}/${position.side}/${position.rights}/${ep}`;
}

function insufficientMaterial(board) {
  let minorCount = 0;
  let bishopColor = -1;
  let knights = 0;
  for (const square of SQUARES) {
    const piece = Math.abs(board[square]);
    if (!piece || piece === KING) continue;
    if (piece !== BISHOP && piece !== KNIGHT) return false;
    minorCount++;
    if (piece === KNIGHT) {
      knights++;
    } else {
      const color = ((square >> 3) + square) & 1;
      if (bishopColor !== -1 && color !== bishopColor) return false;
      bishopColor = color;
    }
  }
  return minorCount <= 1 || knights === 0;
}

function drawReason(position, repetitions) {
  if (insufficientMaterial(position.board)) return 'insufficient material';
  if (repetitions >= 3) return 'threefold repetition';
  if (position.halfmoves >= 100) return '50 moves without a pawn move or capture';
  return '';
}

function center(square) {
  return 14 - Math.abs((square & 7) * 2 - 7) - Math.abs((square >> 3) * 2 - 7);
}

function evaluate(position) {
  const { board, side } = position;
  let score = 0;
  let heavy = 0;
  let material = 0;
  let nonKings = 0;
  for (const square of SQUARES) {
    if (!board[square]) continue;
    const piece = Math.abs(board[square]);
    if (piece === KING) continue;
    const owner = Math.sign(board[square]);
    const row = square >> 3;
    nonKings++;
    material += owner * VALUES[piece];
    let placement = 0;
    if (piece === PAWN) {
      const advance = owner === WHITE ? 6 - row : row - 1;
      placement = 6 * advance + center(square);
    } else if (piece === KNIGHT || piece === BISHOP) {
      placement = (piece === KNIGHT ? 5 : 3) * center(square);
    } else if (piece === QUEEN || piece === ROOK) {
      heavy += VALUES[piece];
      placement = center(square);
    }
    score += owner * (VALUES[piece] + placement);
  }
  for (const owner of [WHITE, BLACK]) {
    const king = kingSquare(position, owner);
    const homeRow = owner === WHITE ? 7 : 0;
    if (heavy > 1020) {
      const onHomeSide = (king >> 3) === homeRow && Math.abs((king & 7) - 3.5) >= 2.5;
      score += owner * (onHomeSide ? 30 : -3 * center(king));
    } else {
      score += owner * (5 * center(king));
    }
  }
  if (nonKings <= 4 && Math.abs(material) >= VALUES[ROOK]) {
    const leader = Math.sign(material);
    const defendingKing = kingSquare(position, -leader);
    const attackingKing = kingSquare(position, leader);
    const distance = Math.abs((attackingKing >> 3) - (defendingKing >> 3)) +
      Math.abs((attackingKing & 7) - (defendingKing & 7));
    score += leader * (8 * (14 - center(defendingKing)) + 4 * (14 - distance));
  }
  return score * side;
}

function orderMoves(position, moves) {
  const priority = move => {
    const attacker = Math.abs(position.board[move.from]);
    const captured = move.enPassant ? PAWN : Math.abs(position.board[move.to]);
    const capture = captured ? 10 * VALUES[captured] - (attacker === KING ? 1000 : VALUES[attacker]) : 0;
    return capture + (VALUES[move.promotion] || 0) + center(move.to) - center(move.from);
  };
  return moves.sort((first, second) => priority(second) - priority(first));
}

const MATE = 30000;
const SEARCH_LIMIT = Symbol('Chess search budget');

function searchPosition(position, depth, ply, alpha, beta, search) {
  if (++search.nodes > search.maxNodes ||
      (search.nodes % 16 === 0 && performance.now() >= search.deadline)) throw SEARCH_LIMIT;
  const moves = legalMoves(position);
  const checked = inCheck(position);
  if (moves.length === 0) return checked ? -MATE + ply : 0;

  // Returning to the same position takes at least four reversible half-moves.
  const key = position.halfmoves >= 4 ? positionKey(position, moves) : null;
  const occurrences = key ? (search.repetitions.get(key) || 0) + 1 : 0;
  if (drawReason(position, occurrences)) return 0;
  if (depth <= -2) return evaluate(position);

  let best = -Infinity;
  let candidates = moves;
  if (depth <= 0 && !checked) {
    best = evaluate(position);
    if (best >= beta) return best;
    alpha = Math.max(alpha, best);
    candidates = moves.filter(move => position.board[move.to] || move.enPassant || move.promotion);
  }

  if (key) search.repetitions.set(key, occurrences);
  try {
    for (const move of orderMoves(position, candidates)) {
      const next = playMove(position, move);
      const score = -searchPosition(next, depth - 1, ply + 1, -beta, -alpha, search);
      best = Math.max(score, best);
      alpha = Math.max(score, alpha);
      if (alpha >= beta) break;
    }
  } finally {
    if (key) {
      if (occurrences > 1) search.repetitions.set(key, occurrences - 1);
      else search.repetitions.delete(key);
    }
  }
  return best;
}

function chooseComputerMove(position, repetitions) {
  const candidates = orderMoves(position, legalMoves(position));
  let best = candidates[0];
  const search = { repetitions, nodes: 0, maxNodes: 28000, deadline: performance.now() + 235 };
  for (let depth = 1; depth <= 4; depth++) {
    let bestScore = -Infinity;
    let bestIndex = 0;
    try {
      for (const [index, move] of candidates.entries()) {
        const score = -searchPosition(playMove(position, move), depth - 1, 1, -Infinity, -bestScore, search);
        if (score > bestScore) {
          bestScore = score;
          bestIndex = index;
        }
      }
    } catch (error) {
      if (error !== SEARCH_LIMIT) throw error;
      break;
    }
    best = candidates[bestIndex];
    if (Math.abs(bestScore) >= MATE - 8) break;
    // Start the next iteration with the previous best move.
    candidates.splice(bestIndex, 1);
    candidates.unshift(best);
  }
  return best;
}

// Using this module as a worker keeps search off the browser's event loop.
if (typeof DedicatedWorkerGlobalScope !== 'undefined' && self instanceof DedicatedWorkerGlobalScope) {
  self.onmessage = ({ data: { position, repetitions } }) => {
    self.postMessage(chooseComputerMove(position, repetitions));
  };
}

function squareName(square) {
  return `${FILES[square & 7]}${8 - (square >> 3)}`;
}

// Original low-resolution silhouettes drawn on a 24 × 24 grid.
const PIECES = [
  '',
  'M9 4H15V6H17V10H15V13L18 17V19H6V17L9 13V10H7V6H9Z M5 19H19V22H5Z',
  'M7 19V16L13 10L12 8L8 12H4V9L8 4H11V2L15 5H17L20 10V19Z M5 19H20V22H5Z M9 7H10',
  'M12 2L17 7V11L15 13L18 17V19H6V17L9 13L7 11V7Z M5 19H19V22H5Z M15 5L11 10',
  'M4 4H8V7H10V4H14V7H16V4H20V10L17 12V16L19 18V19H5V18L7 16V12L4 10Z M4 19H20V22H4Z M7 12H17',
  'M3 5L7 8L9 4L12 8L15 4L17 8L21 5L18 14L19 17V19H5V17L6 14Z M4 19H20V22H4Z M6 14H18',
  'M10 2H14V5H17V8H14V10L18 9L20 12L17 17V19H7V17L4 12L6 9L10 10V8H7V5H10Z M5 19H19V22H5Z M7 17H17'
];

function pieceArt(piece) {
  return `<svg class="chess-piece" data-side="${piece > 0 ? 'white' : 'black'}"
    viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${PIECES[Math.abs(piece)]}"/></svg>`;
}

const STYLES = `
  .chess-terminal {
    --chess-ink: var(--display-fg, #fff);
    --chess-muted: var(--display-muted, #c6c6f5);
    --chess-accent: var(--display-accent, #fefe54);
    --chess-frame: var(--display-panel, #bbb);
    --chess-dark: var(--display-panel-text, #000);
    --chess-light: var(--display-bevel-light, #fff);
    --chess-edge: var(--display-border, #7f7fc7);
    width: 100%;
    max-width: 440px;
    box-sizing: border-box;
    margin-inline: auto;
    border: 1px solid var(--chess-edge);
    padding: clamp(4px, 1.8vw, 10px);
    background: var(--display-surface, #00007c);
    color: var(--chess-ink);
    font: 13px/1.4 monospace;
  }
  .chess-terminal .chess-readout {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 0 10px;
    padding: 3px 4px 6px;
    color: var(--chess-muted);
    font-size: 12px;
  }
  .chess-terminal .chess-readout strong {
    color: var(--chess-accent);
    letter-spacing: .08em;
  }
  .chess-terminal .chess-board {
    display: grid;
    border: 2px solid var(--chess-edge);
    container-type: inline-size;
  }
  .chess-terminal .chess-row {
    display: grid;
    grid-template-columns: repeat(8, minmax(0, 1fr));
  }
  .chess-terminal button {
    padding: 0;
    margin: 0;
    border: 0;
    border-radius: 0;
    box-shadow: none;
    text-shadow: none;
    font: inherit;
    cursor: pointer;
    touch-action: manipulation;
  }
  .chess-terminal .chess-square {
    box-sizing: border-box;
    display: grid;
    place-items: center;
    position: relative;
    width: 100%;
    aspect-ratio: 1;
    background: var(--chess-frame);
    color: var(--chess-dark);
  }
  .chess-terminal [data-dark] .chess-square {
    background: var(--chess-edge);
    background: color-mix(in srgb, var(--chess-edge) 70%, var(--chess-dark));
    color: var(--chess-light);
  }
  .chess-terminal [data-last] .chess-square {
    box-shadow: inset 0 0 0 2px currentColor;
  }
  .chess-terminal [aria-selected="true"] .chess-square {
    box-shadow: inset 0 0 0 1px var(--chess-dark), inset 0 0 0 4px var(--chess-accent),
      inset 0 0 0 5px var(--chess-light);
  }
  .chess-terminal [data-legal] .chess-square::after {
    content: "";
    position: absolute;
    z-index: 1;
    width: 23%;
    aspect-ratio: 1;
    box-sizing: border-box;
    border: 1px solid var(--chess-dark);
    background: var(--chess-accent);
    outline: 1px solid var(--chess-light);
    border-radius: 50%;
    pointer-events: none;
  }
  .chess-terminal [data-capture] .chess-square::after {
    width: auto;
    inset: 2px;
    border: 2px dashed var(--chess-accent);
    outline: 1px solid var(--chess-light);
    border-radius: 0;
    background: transparent;
  }
  .chess-terminal [data-check] .chess-square::before {
    content: "!";
    position: absolute;
    z-index: 1;
    inset: 1px 1px auto auto;
    padding-inline: 2px;
    line-height: 1;
    font-weight: bold;
    color: var(--chess-dark);
    background: var(--chess-accent);
    pointer-events: none;
  }
  .chess-terminal .chess-square:focus-visible,
  .chess-terminal .chess-choice:focus-visible {
    z-index: 2;
    outline: 2px dashed currentColor;
    outline-offset: -3px;
  }
  .chess-terminal .chess-piece {
    display: block;
    width: 78%;
    height: 78%;
    overflow: visible;
    pointer-events: none;
    fill: var(--chess-light);
    stroke: var(--chess-dark);
    stroke-width: 1.4;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  .chess-terminal .chess-piece[data-side="black"] {
    fill: var(--chess-dark);
    stroke: var(--chess-light);
  }
  .chess-terminal .chess-man { display: contents; }
  .chess-terminal .chess-coordinate {
    position: absolute;
    z-index: 1;
    line-height: 1;
    font-size: 9px;
    font-size: clamp(8px, 2.9cqw, 11px);
    font-weight: bold;
    pointer-events: none;
  }
  .chess-terminal .chess-rank { inset: 1px auto auto 2px; }
  .chess-terminal .chess-file { inset: auto 2px 1px auto; }
  .chess-terminal :is(.chess-status, .chess-help, .chess-promotion p) {
    margin: 5px 0 0;
  }
  .chess-terminal .chess-status {
    min-height: 2.8em;
    color: var(--chess-ink);
  }
  .chess-terminal .chess-help {
    color: var(--chess-muted);
    font-size: 12px;
    border-top: 1px solid var(--chess-edge);
    padding-top: 5px;
  }
  .chess-terminal .chess-promotion {
    margin: 0 0 6px;
    border: 1px solid var(--chess-edge);
    padding: 4px;
  }
  .chess-terminal .chess-promotion p { margin: 0 0 4px; }
  .chess-terminal .chess-choices {
    display: grid;
    gap: 3px;
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .chess-terminal .chess-choice {
    min-height: 44px;
    background: var(--chess-frame);
    color: var(--chess-dark);
    font-size: 11px;
  }
  .chess-terminal .chess-choice svg {
    margin: 1px auto;
    width: 20px;
    height: 20px;
  }
  .chess-terminal[data-waiting] button { cursor: default; }
  @media (forced-colors: active) {
    .chess-terminal .chess-square { border: 1px solid CanvasText; }
    .chess-terminal [data-dark] .chess-square { border-style: dotted; }
    .chess-terminal [aria-selected="true"] .chess-square { border: 3px double Highlight; }
    .chess-terminal [data-legal] .chess-square::after {
      forced-color-adjust: none;
      border-color: CanvasText;
      background: Highlight;
      outline-color: Canvas;
    }
    .chess-terminal [data-capture] .chess-square::after {
      border-color: Highlight;
      background: transparent;
      outline-color: CanvasText;
    }
    .chess-terminal .chess-piece { forced-color-adjust: none; }
    .chess-terminal [data-last] .chess-square { border-style: dashed; }
  }
`;

function buildBoard() {
  return Array.from({ length: 8 }, (_, row) => {
    const columns = Array.from({ length: 8 }, (_, file) => {
      const square = row * 8 + file;
      const rank = file === 0 ? `<span class="chess-coordinate chess-rank" aria-hidden="true">${8 - row}</span>` : '';
      const letter = row === 7 ? `<span class="chess-coordinate chess-file" aria-hidden="true">${FILES[file]}</span>` : '';
      const shade = (row + file) % 2 ? ' data-dark' : '';
      return `<div role="gridcell" aria-selected="false"${shade}><button type="button" class="chess-square"
        data-square="${square}" tabindex="-1"><span class="chess-man" aria-hidden="true"></span>${rank}${letter}</button></div>`;
    }).join('');
    return `<div role="row" class="chess-row">${columns}</div>`;
  }).join('');
}

function describeMove(position, move) {
  if (move.castle) return move.to > move.from ? 'O-O' : 'O-O-O';
  const piece = NOTATION[Math.abs(position.board[move.from])];
  const joiner = position.board[move.to] || move.enPassant ? '×' : '–';
  const promotion = move.promotion ? `=${NOTATION[move.promotion]}` : '';
  return `${piece}${squareName(move.from)}${joiner}${squareName(move.to)}${promotion}`;
}

export default function mount(root, api) {
  root.innerHTML = `<style>${STYLES}</style><section class="chess-terminal" aria-label="Chess Terminal">
    <div class="chess-readout"><strong>WHITE / YOU</strong><span data-chess-moves>0 moves</span><span>BLACK / CPU</span></div>
    <div class="chess-promotion" role="group" aria-label="Pawn promotion" hidden>
      <p>Promote pawn to:</p>
      <div class="chess-choices">${PROMOTIONS.map(piece => `<button type="button" class="chess-choice"
        data-promote="${piece}">${pieceArt(piece)}${NAMES[piece]}</button>`).join('')}</div>
      <p>C cancels on keyboard. Tap the board to cancel on touch.</p>
    </div>
    <div class="chess-board" role="grid" aria-label="Chessboard, White at the bottom">${buildBoard()}</div>
    <p class="chess-status" role="status" aria-atomic="true"></p>
    <p class="chess-help">Tap a piece, then its destination. Keys: arrows to focus, Enter/Space to select, C to clear.</p>
  </section>`;

  const terminal = root.querySelector('.chess-terminal');
  const grid = root.querySelector('.chess-board');
  const buttons = [...grid.querySelectorAll('button')];
  const promotionPanel = root.querySelector('.chess-promotion');
  const status = root.querySelector('.chess-status');
  const readout = root.querySelector('[data-chess-moves]');
  let position = initialPosition();
  let moves = legalMoves(position);
  const repetitions = new Map([[positionKey(position, moves), 1]]);
  let selected = -1;
  let focused = 52;
  let promotionMoves = [];
  let previous;
  let previousText = '';
  let message = '';
  let score = 0;
  let outcome = null;
  let paused = false;
  let dead = false;
  let worker;
  let timer;

  function focusSquare(square, focus = true) {
    buttons[focused].tabIndex = -1;
    buttons[focused].removeAttribute('data-arcade-autofocus');
    focused = square;
    buttons[focused].tabIndex = 0;
    buttons[focused].setAttribute('data-arcade-autofocus', '');
    if (focus) buttons[focused].focus({ preventScroll: true });
  }

  function render() {
    const checked = inCheck(position);
    const destinations = new Map(moves.filter(move => move.from === selected).map(move => [move.to, move]));
    for (const [square, button] of buttons.entries()) {
      const cell = button.parentElement;
      const piece = position.board[square];
      const mark = button.firstElementChild;
      if (mark.dataset.piece !== String(piece)) {
        mark.innerHTML = piece ? pieceArt(piece) : '';
        mark.dataset.piece = piece;
      }
      const move = destinations.get(square);
      const capture = move && (piece || move.enPassant);
      const kingChecked = checked && square === kingSquare(position);
      const owner = piece > 0 ? 'White' : 'Black';
      const name = piece ? `${owner} ${NAMES[Math.abs(piece)]}` : 'empty';
      button.setAttribute('aria-label', [
        squareName(square), name, kingChecked && 'in check', move && (capture ? 'legal capture' : 'legal move')
      ].filter(Boolean).join(', '));
      cell.setAttribute('aria-selected', String(square === selected));
      cell.toggleAttribute('data-legal', Boolean(move));
      cell.toggleAttribute('data-capture', Boolean(capture));
      cell.toggleAttribute('data-check', kingChecked);
      cell.toggleAttribute('data-last', previous?.from === square || previous?.to === square);
    }
    terminal.toggleAttribute('data-waiting', paused || Boolean(outcome) || position.side === BLACK);
    promotionPanel.hidden = promotionMoves.length === 0;
    readout.textContent = `${score} ${score === 1 ? 'move' : 'moves'}`;
    let update = outcome?.text;
    if (!update) {
      if (paused) update = 'Paused.';
      else if (promotionMoves.length) update = 'Choose a promotion piece.';
      else if (message) update = message;
      else if (position.side === BLACK) update = checked ? 'Black is in check. CPU thinking…' : 'Black to move. CPU thinking…';
      else update = checked ? 'White is in check. Your move.' : 'White to move. Your turn.';
    }
    const text = previousText ? `${previousText} · ${update}` : update;
    if (status.textContent !== text) status.textContent = text;
  }

  function commit(move) {
    const player = position.side === WHITE;
    previous = move;
    previousText = `${player ? 'White' : 'Black'} ${describeMove(position, move)}`;
    position = playMove(position, move);
    moves = legalMoves(position);
    const key = positionKey(position, moves);
    const occurrences = (repetitions.get(key) || 0) + 1;
    repetitions.set(key, occurrences);
    selected = -1;
    promotionMoves = [];
    message = '';
    if (player) score++;

    if (moves.length === 0) {
      if (inCheck(position)) {
        outcome = { won: player, text: player ? 'Checkmate. White wins!' : 'Checkmate. Black wins.' };
      } else {
        outcome = { won: false, text: 'Draw by stalemate.' };
      }
    } else {
      const draw = drawReason(position, occurrences);
      if (draw) outcome = { won: false, text: `Draw: ${draw}.` };
    }
    render();

    if (player) api.report({ score });
    if (outcome) {
      if (outcome.won) api.sound('win');
      else if (outcome.text.startsWith('Checkmate')) api.sound('lose');
      api.finish({ score, won: outcome.won });
      return;
    }
    api.sound(position.side === BLACK ? 'move' : 'hit');
    if (player) scheduleComputer();
  }

  function chooseSquare(square) {
    if (paused || outcome || position.side !== WHITE) return;
    if (promotionMoves.length) {
      clearSelection();
      return;
    }
    const legal = moves.filter(move => move.from === selected && move.to === square);
    if (legal.length > 1) {
      promotionMoves = legal;
      render();
      promotionPanel.querySelector('button').focus();
      return;
    }
    if (legal.length === 1) {
      commit(legal[0]);
      return;
    }
    if (position.board[square] > 0) {
      selected = selected === square ? -1 : square;
      const total = moves.filter(move => move.from === selected).length;
      message = selected === -1 ? '' : `${squareName(square)} selected. ${total} legal ${total === 1 ? 'destination' : 'destinations'}.`;
    } else {
      message = selected === -1 ? 'Select a White piece to move.' : `${squareName(square)} is not a legal destination.`;
    }
    render();
  }

  function clearSelection() {
    promotionMoves = [];
    selected = -1;
    message = '';
    render();
    focusSquare(focused);
  }

  function cancelComputer() {
    clearTimeout(timer);
    if (worker) worker.terminate();
    worker = null;
  }

  function finishComputer(move) {
    cancelComputer();
    if (dead || paused || outcome || position.side !== BLACK) return;
    const matching = moves.find(candidate => candidate.from === move?.from &&
      candidate.to === move?.to && candidate.promotion === move?.promotion);
    commit(matching || moves[0]);
  }

  function searchOnMainThread() {
    // Local fallback for browsers that disallow module workers. Evaluate one
    // candidate per task with a short per-candidate budget to keep input live.
    const candidates = orderMoves(position, [...moves]);
    let best = candidates[0];
    let bestScore = -Infinity;
    let index = 0;
    function nextCandidate() {
      const move = candidates[index++];
      const next = playMove(position, move);
      let value = -evaluate(next);
      try {
        const search = { repetitions, nodes: 0, maxNodes: 340, deadline: performance.now() + 7 };
        value = -searchPosition(next, 1, 1, -Infinity, Infinity, search);
      } catch (error) {
        if (error !== SEARCH_LIMIT) throw error;
      }
      if (value > bestScore) {
        bestScore = value;
        best = move;
      }
      if (index < candidates.length) timer = setTimeout(nextCandidate, 0);
      else finishComputer(best);
    }
    timer = setTimeout(nextCandidate, 0);
  }

  function scheduleComputer() {
    // Let the move and thinking indicator paint before a reply can arrive.
    timer = setTimeout(() => {
      try {
        const opponent = new Worker(import.meta.url, { type: 'module' });
        worker = opponent;
        opponent.onmessage = event => {
          if (worker === opponent) finishComputer(event.data);
        };
        opponent.onerror = () => {
          if (worker !== opponent) return;
          cancelComputer();
          searchOnMainThread();
        };
        opponent.postMessage({ position, repetitions });
        timer = setTimeout(() => {
          cancelComputer();
          searchOnMainThread();
        }, 1200);
      } catch {
        cancelComputer();
        searchOnMainThread();
      }
    }, 180);
  }

  function onClick(event) {
    if (paused || outcome) return;
    const button = event.target.closest('button');
    if (button?.hasAttribute('data-square')) {
      const square = Number(button.dataset.square);
      focusSquare(square);
      chooseSquare(square);
    } else if (button?.hasAttribute('data-promote')) {
      const move = promotionMoves.find(option => option.promotion === Number(button.dataset.promote));
      if (move) {
        focusSquare(move.to);
        commit(move);
      }
    }
  }

  function onKey(event) {
    if (paused || outcome || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const square = event.target.closest('[data-square]');
    if (event.key.toLowerCase() === 'c' && position.side === WHITE) {
      event.preventDefault();
      event.stopPropagation();
      clearSelection();
      return;
    }
    if (!square) return;
    let target;
    switch (event.key) {
      case 'ArrowUp': target = offset(focused, -1, 0); break;
      case 'ArrowDown': target = offset(focused, 1, 0); break;
      case 'ArrowLeft': target = offset(focused, 0, -1); break;
      case 'ArrowRight': target = offset(focused, 0, 1); break;
      case 'Home': target = focused & ~7; break;
      case 'End': target = focused | 7; break;
      default: return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (target !== -1) focusSquare(target);
  }

  terminal.addEventListener('click', onClick);
  terminal.addEventListener('keydown', onKey);
  focusSquare(focused, false);
  render();

  return {
    pause() {
      if (dead || paused || outcome) return;
      paused = true;
      cancelComputer();
      render();
    },
    resume() {
      if (dead || !paused || outcome) return;
      paused = false;
      render();
      if (position.side === BLACK) scheduleComputer();
    },
    destroy() {
      dead = true;
      cancelComputer();
      terminal.removeEventListener('click', onClick);
      terminal.removeEventListener('keydown', onKey);
      root.replaceChildren();
    }
  };
}
