const SIDE = 9;
const BOX_SIDE = 3;
const DIGITS = Array.from({ length: SIDE }, (_, index) => index + 1);
const CELLS = Array.from({ length: SIDE * SIDE }, (_, index) => index);
const ROWS = CELLS.map((index) => Math.floor(index / SIDE));
const COLUMNS = CELLS.map((index) => index % SIDE);
const BOXES = CELLS.map((index) =>
  Math.floor(ROWS[index] / BOX_SIDE) * BOX_SIDE + Math.floor(COLUMNS[index] / BOX_SIDE)
);
const ALL_DIGITS = (1 << SIDE) - 1;
const DIGIT_COUNTS = Array.from({ length: ALL_DIGITS + 1 }, (_, mask) => {
  let count = 0;
  for (; mask; mask &= mask - 1) count += 1;
  return count;
});
const SEARCH_LIMIT = 512;
const TARGET_CLUES = 35;

function shuffled(values) {
  const result = values.slice();
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function makeMasks() {
  return {
    rows: Array(SIDE).fill(0),
    columns: Array(SIDE).fill(0),
    boxes: Array(SIDE).fill(0),
  };
}

function candidates({ rows, columns, boxes }, index) {
  return ALL_DIGITS & ~(rows[ROWS[index]] | columns[COLUMNS[index]] | boxes[BOXES[index]]);
}

// In a valid grid each digit is only present once per unit, so toggling its
// bit works for both adding a new digit and undoing that same placement.
function toggleDigit({ rows, columns, boxes }, index, digit) {
  const bit = 1 << (digit - 1);
  rows[ROWS[index]] ^= bit;
  columns[COLUMNS[index]] ^= bit;
  boxes[BOXES[index]] ^= bit;
}

function makeSolution() {
  const grid = Array(CELLS.length).fill(0);
  const masks = makeMasks();
  const cellOrder = shuffled(CELLS);
  let stepsLeft = SEARCH_LIMIT;

  function fill() {
    stepsLeft -= 1;
    let cell = -1;
    let options = 0;
    let fewest = SIDE + 1;
    for (const index of cellOrder) {
      if (grid[index]) continue;
      const available = candidates(masks, index);
      const count = DIGIT_COUNTS[available];
      if (count === 0) return false;
      if (count < fewest) {
        cell = index;
        options = available;
        fewest = count;
      }
    }
    if (cell === -1) return true;

    for (const digit of shuffled(DIGITS)) {
      if (stepsLeft === 0) break;
      if (!(options & (1 << (digit - 1)))) continue;
      grid[cell] = digit;
      toggleDigit(masks, cell, digit);
      if (fill()) return true;
      grid[cell] = 0;
      toggleDigit(masks, cell, digit);
    }
    return false;
  }

  if (fill()) return grid;

  // Shift rows by three within a band and by one between bands. This
  // always yields a valid grid, even if randomized search uses its budget.
  const digits = shuffled(DIGITS);
  return CELLS.map((index) => {
    const row = ROWS[index];
    return digits[(row * BOX_SIDE + Math.floor(row / BOX_SIDE) + COLUMNS[index]) % SIDE];
  });
}

function solvesWithSingles(givens) {
  const grid = givens.slice();
  const masks = makeMasks();
  let remaining = 0;

  for (const index of CELLS) {
    if (grid[index]) toggleDigit(masks, index, grid[index]);
    else remaining += 1;
  }

  while (remaining > 0) {
    const before = remaining;
    for (const index of CELLS) {
      if (grid[index]) continue;
      const options = candidates(masks, index);
      if (DIGIT_COUNTS[options] !== 1) continue;
      const digit = 32 - Math.clz32(options);
      grid[index] = digit;
      toggleDigit(masks, index, digit);
      remaining -= 1;
    }
    if (remaining === before) return false;
  }
  return true;
}

export function createPuzzle() {
  const solution = makeSolution();
  const givens = solution.slice();
  let clues = givens.length;

  // Only keep removals if every blank can still be filled with forced moves.
  // Each forced digit must appear in any completion, proving uniqueness.
  for (const index of shuffled(CELLS)) {
    givens[index] = 0;
    if (solvesWithSingles(givens)) {
      clues -= 1;
      if (clues === TARGET_CLUES) break;
    } else {
      givens[index] = solution[index];
    }
  }

  return { givens, solution };
}
