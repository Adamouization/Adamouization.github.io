const columns = 16;
const rows = 12;
const tile = 16;
const rim = 8;
const boardWidth = columns * tile + rim * 2;
const boardHeight = rows * tile + rim * 2;
const turnLimit = 2;

const right = { x: 1, y: 0, angle: 0 };
const down = { x: 0, y: 1, angle: Math.PI / 2 };
const left = { x: -1, y: 0, angle: Math.PI };
const up = { x: 0, y: -1, angle: -Math.PI / 2 };
const directions = { up, left, down, right };
const keys = {
  arrowup: up, arrowleft: left, arrowdown: down, arrowright: right,
  w: up, a: left, s: down, d: right
};

const readyInstruction = 'Steer to start. Collect fruit; avoid the fence and your tail.';
const sameCell = (a, b) => a.x === b.x && a.y === b.y;

function nextFruit(snake) {
  const occupied = new Set(snake.map(({ x, y }) => y * columns + x));
  const free = [];
  for (let index = 0; index < columns * rows; index++) {
    if (!occupied.has(index)) free.push(index);
  }
  if (!free.length) return null;
  const index = free[Math.floor(Math.random() * free.length)];
  return { x: index % columns, y: Math.floor(index / columns) };
}

function readPalette(element, forcedColors) {
  if (forcedColors) {
    return { bg: 'Canvas', fg: 'CanvasText', accent: 'Highlight', panel: 'CanvasText', ink: 'Canvas' };
  }
  const style = getComputedStyle(element);
  return {
    bg: style.getPropertyValue('--display-bg').trim() || '#0000a8',
    fg: style.getPropertyValue('--display-fg').trim() || '#fff',
    accent: style.getPropertyValue('--display-accent').trim() || '#fefe54',
    panel: style.getPropertyValue('--display-panel').trim() || '#bbb',
    ink: style.getPropertyValue('--display-panel-text').trim() || '#000'
  };
}

function drawOrchard(ctx, colors) {
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, boardWidth, boardHeight);
  ctx.strokeStyle = colors.panel;
  ctx.strokeRect(1.5, 1.5, boardWidth - 3, boardHeight - 3);
  ctx.strokeRect(rim - 0.5, rim - 0.5, columns * tile + 1, rows * tile + 1);

  // A plated fence, with warning stripes along the edge of the playable grid.
  ctx.fillStyle = colors.accent;
  for (let x = rim; x < boardWidth - rim; x += tile) {
    ctx.fillRect(x + 2, 4, 4, 1);
    ctx.fillRect(x + 10, boardHeight - 5, 4, 1);
  }
  for (let y = rim; y < boardHeight - rim; y += tile) {
    ctx.fillRect(4, y + 2, 1, 4);
    ctx.fillRect(boardWidth - 5, y + 10, 1, 4);
  }

  // Alternating orchard plots and small, static seedling marks.
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const x = rim + col * tile;
      const y = rim + row * tile;
      ctx.fillStyle = colors.fg;
      if ((col + row) % 2) {
        ctx.globalAlpha = 0.075;
        ctx.fillRect(x, y, tile, tile);
      }
      ctx.globalAlpha = 0.22;
      ctx.fillRect(x + 2, y + 2, 1, 1);
      if ((col + row * 3) % 7 === 0) {
        ctx.fillRect(x + 11, y + 11, 1, 3);
        ctx.fillRect(x + 10, y + 12, 3, 1);
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawFruit(ctx, colors, fruit) {
  const x = rim + fruit.x * tile;
  const y = rim + fruit.y * tile;
  ctx.fillStyle = colors.accent;
  ctx.fillRect(x + 8, y + 2, 4, 2);
  ctx.fillRect(x + 7, y + 3, 2, 4);
  ctx.fillRect(x + 4, y + 6, 8, 8);
  ctx.fillRect(x + 2, y + 7, 12, 5);
  ctx.fillStyle = colors.bg;
  ctx.fillRect(x + 7, y + 6, 2, 1);
  ctx.fillRect(x + 11, y + 10, 1, 2);
  ctx.fillStyle = colors.fg;
  ctx.fillRect(x + 4, y + 8, 2, 2);
  ctx.fillRect(x + 4, y + 10, 1, 1);
}

function drawSnake(ctx, colors, snake, direction, crashed) {
  for (let index = snake.length - 1; index >= 0; index--) {
    const cell = snake[index];
    const x = rim + cell.x * tile;
    const y = rim + cell.y * tile;
    const head = index === 0;
    ctx.fillStyle = colors.panel;
    for (const neighbor of [snake[index - 1], snake[index + 1]]) {
      if (!neighbor) continue;
      const dx = neighbor.x - cell.x;
      const dy = neighbor.y - cell.y;
      ctx.fillRect(x + 5 + dx * 5, y + 5 + dy * 5, 6, 6);
    }
    if (!head) {
      ctx.fillRect(x + 3, y + 3, 10, 10);
      ctx.fillStyle = colors.ink;
      ctx.fillRect(x + 6, y + 7, 4, 3);
      ctx.fillStyle = colors.accent;
      ctx.fillRect(x + 6, y + 7, 2, 1);
      continue;
    }

    ctx.save();
    ctx.translate(x + tile / 2, y + tile / 2);
    ctx.rotate(direction.angle);
    ctx.fillStyle = crashed ? colors.accent : colors.fg;
    ctx.fillRect(-6, -5, 12, 10);
    ctx.fillRect(-4, -6, 8, 12);
    ctx.fillRect(6, -3, 1, 6);
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, -4, 3, 3);
    ctx.fillRect(0, 1, 3, 3);
    ctx.fillRect(5, -2, 1, 1);
    ctx.fillRect(5, 1, 1, 1);
    ctx.fillStyle = colors.accent;
    ctx.fillRect(-4, -1, 2, 2);
    ctx.restore();
  }
}

export default function mount(root, api) {
  const game = document.createElement('section');
  game.className = 'orchard-coil';
  game.setAttribute('aria-label', 'Orchard Coil');
  game.innerHTML = `
    <style>
      .orchard-coil {
        width: 100%;
        max-width: 560px;
        margin: 0 auto;
        background: var(--display-bg, #0000a8);
        color: var(--display-fg, #fff);
        font: max(14px, .875rem)/1.45 monospace;
      }
      .orchard-coil .coil-ledger {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 0 1em;
        padding: .35em .65em;
        border: 2px solid;
        background: var(--display-panel, #bbb);
        color: var(--display-panel-text, #000);
      }
      .orchard-coil .coil-ledger strong { text-transform: uppercase; }
      .orchard-coil canvas {
        display: block;
        width: 100%;
        height: auto;
        image-rendering: pixelated;
        touch-action: none;
        margin-block: .35em;
      }
      .orchard-coil :focus-visible {
        outline: 2px dashed var(--display-accent, #fefe54);
        outline-offset: 2px;
      }
      .orchard-coil .coil-controls {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: .5em 1em;
        flex-wrap: wrap;
      }
      .orchard-coil .coil-guide { flex: 1 1 110px; }
      .orchard-coil p { margin: .3em 0; }
      .orchard-coil .coil-status { color: var(--display-accent, #fefe54); }
      .orchard-coil .coil-pad {
        display: grid;
        grid-template-columns: repeat(3, 44px);
        grid-template-areas: '. up .' 'left down right';
        gap: 4px;
        margin-inline-start: auto;
      }
      .orchard-coil button {
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        padding: 0;
        font: bold 18px/1 monospace;
        border: 2px outset var(--display-panel, #bbb);
        background: var(--display-panel, #bbb);
        color: var(--display-panel-text, #000);
        cursor: pointer;
        touch-action: manipulation;
      }
      .orchard-coil button:active { border-style: inset; }
      @media (forced-colors: active) {
        .orchard-coil :focus-visible { outline-color: Highlight; }
      }
    </style>
    <div class="coil-ledger">
      <strong>Orchard // 01</strong>
      <span>Fruit <b class="coil-score">000</b></span>
    </div>
    <canvas width="${boardWidth}" height="${boardHeight}" tabindex="0" data-arcade-autofocus
      aria-label="Orchard Coil board. Use arrow keys or W A S D to steer.">
      Orchard Coil requires canvas support.
    </canvas>
    <div class="coil-controls">
      <div class="coil-guide">
        <p class="coil-status" role="status">${readyInstruction}</p>
        <p>Arrows / WASD / swipe</p>
      </div>
      <div class="coil-pad" role="group" aria-label="Steering">
        <button type="button" data-steer="up" style="grid-area:up" aria-label="Steer up">↑</button>
        <button type="button" data-steer="left" style="grid-area:left" aria-label="Steer left">←</button>
        <button type="button" data-steer="down" style="grid-area:down" aria-label="Steer down">↓</button>
        <button type="button" data-steer="right" style="grid-area:right" aria-label="Steer right">→</button>
      </div>
    </div>`;
  const canvas = game.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Orchard Coil requires canvas support.');
  root.append(game);

  const status = game.querySelector('.coil-status');
  const scoreLabel = game.querySelector('.coil-score');
  const forcedColors = matchMedia('(forced-colors: active)');
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const snake = [{ x: 5, y: 6 }, { x: 4, y: 6 }, { x: 3, y: 6 }];
  const turns = [];
  let direction = right;
  let fruit = { x: 8, y: 6 };
  let score = 0;
  let timer;
  let gesture;
  let started = false;
  let paused = false;
  let ended = false;
  let crashed = false;
  let destroyed = false;
  let colors;

  function render() {
    drawOrchard(ctx, colors);
    if (fruit) drawFruit(ctx, colors, fruit);
    drawSnake(ctx, colors, snake, direction, crashed);
  }

  function refreshPalette() {
    colors = readPalette(game, forcedColors.matches);
    render();
  }

  function finish(won, message) {
    ended = true;
    status.textContent = message;
    api.sound(won ? 'win' : 'lose');
    api.finish({ score, won });
  }

  function step() {
    if (paused || ended || destroyed) return;
    direction = turns.shift() || direction;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    const withinFence = head.x >= 0 && head.x < columns && head.y >= 0 && head.y < rows;
    const eats = withinFence && sameCell(head, fruit);
    // A non-eating move can enter the tail's cell as the tail vacates it.
    const body = eats ? snake : snake.slice(0, -1);
    const hitsBody = body.some((cell) => sameCell(cell, head));
    if (!withinFence || hitsBody) {
      crashed = true;
      render();
      finish(false, withinFence ? 'Tail hit! Restart for another harvest.' : 'Fence hit! Restart for another harvest.');
      return;
    }

    snake.unshift(head);
    if (!eats) snake.pop();
    if (eats) {
      score++;
      scoreLabel.textContent = String(score).padStart(3, '0');
      fruit = nextFruit(snake);
    }
    render();

    if (eats) {
      api.sound('score');
      api.report({ score });
      if (!fruit) {
        finish(true, 'Orchard full! Harvest complete.');
        return;
      }
    }
    schedule();
  }

  function schedule() {
    if (!paused && !ended && !destroyed) {
      timer = setTimeout(step, Math.max(85, 220 - score * 7));
    }
  }

  function steer(next) {
    if (paused || ended || destroyed) return;
    const previous = turns[turns.length - 1] || direction;
    // Each turn is validated against the heading that will precede it.
    if (next.x * previous.x + next.y * previous.y === -1) return;
    if (next !== previous && turns.length < turnLimit) {
      turns.push(next);
      api.sound('move');
    }
    if (!started) {
      started = true;
      status.textContent = 'Harvest underway.';
      schedule();
    }
  }

  function keydown(event) {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
        event.target.isContentEditable || event.target.closest('input, textarea, select, [role="textbox"]') ||
        paused || ended) return;
    const key = event.key.toLowerCase();
    if (!Object.hasOwn(keys, key)) return;
    const modal = document.querySelector('dialog[open], .modal.in, [aria-modal="true"]:not([hidden]), .fancybox-wrap');
    if (modal && !modal.contains(root)) return;
    event.preventDefault();
    if (!event.repeat) steer(keys[key]);
  }

  function pointerdown(event) {
    if (!event.isPrimary || event.button !== 0 || paused || ended) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  }

  function pointermove(event) {
    if (gesture?.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
    gesture = null;
    steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? right : left) : (dy > 0 ? down : up));
  }

  function endGesture(event) {
    if (gesture?.id === event.pointerId) gesture = null;
  }

  function pause() {
    if (paused || ended || destroyed) return;
    paused = true;
    clearTimeout(timer);
    turns.length = 0;
    if (gesture && canvas.hasPointerCapture(gesture.id)) canvas.releasePointerCapture(gesture.id);
    gesture = null;
    status.textContent = 'Harvest paused.';
  }

  function resume() {
    if (!paused || ended || destroyed) return;
    paused = false;
    status.textContent = started ? 'Harvest underway.' : readyInstruction;
    if (started) schedule();
  }

  function destroy() {
    if (destroyed) return;
    pause();
    destroyed = true;
    listeners.abort();
    observer.disconnect();
    game.remove();
  }

  const observer = new MutationObserver(refreshPalette);
  observer.observe(document.documentElement, { attributeFilter: ['data-display'] });
  forcedColors.addEventListener('change', refreshPalette, options);
  root.addEventListener('keydown', keydown, options);
  canvas.addEventListener('pointerdown', pointerdown, options);
  canvas.addEventListener('pointermove', pointermove, options);
  canvas.addEventListener('pointerup', endGesture, options);
  canvas.addEventListener('pointercancel', endGesture, options);
  canvas.addEventListener('lostpointercapture', endGesture, options);
  for (const button of game.querySelectorAll('[data-steer]')) {
    button.addEventListener('click', () => steer(directions[button.dataset.steer]), options);
  }
  refreshPalette();

  return { pause, resume, destroy };
}
