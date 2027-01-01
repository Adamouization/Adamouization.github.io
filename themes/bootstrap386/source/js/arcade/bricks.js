const WIDTH = 320;
const HEIGHT = 240;
const SIDE = 6;
const CEILING = 12;
const PADDLE_Y = 211;
const PADDLE_HALF = 28;
const RADIUS = 4;
const BRICK_WIDTH = 31;
const BRICK_HEIGHT = 11;
const STEP = 1 / 120;
const PADDLE_SPEED = 295;
const TOP_SPEED = 282;
const movementKeys = new Set(['arrowleft', 'a', 'arrowright', 'd']);

const chambers = [
  {
    name: 'Intake',
    speed: 148,
    plan: [
      '..111..',
      '.11111.',
      '11.1.11',
      '.1...1.'
    ]
  },
  {
    name: 'Heat exchanger',
    speed: 165,
    plan: [
      '11...11',
      '.11.11.',
      '..111..',
      '.11.11.',
      '11...11'
    ]
  },
  {
    name: 'Kiln door',
    speed: 183,
    plan: [
      '.11211.',
      '12...21',
      '1.121.1',
      '12...21',
      '.11111.'
    ]
  }
];

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

function layBricks(chamber) {
  return chamber.plan.flatMap((row, r) => Array.from(row, (tile, c) => ({
    x: 25 + 40 * c,
    y: 29 + 20 * r,
    hp: Number(tile) || 0
  }))).filter(brick => brick.hp);
}

// The core is square, so sweeping its centre against radius-expanded brick
// faces gives the first contact even at full speed or on a corner.
function sweepBrick(ball, brick) {
  const left = brick.x - RADIUS;
  const right = brick.x + BRICK_WIDTH + RADIUS;
  const top = brick.y - RADIUS;
  const bottom = brick.y + BRICK_HEIGHT + RADIUS;
  if ((!ball.vx && (ball.x <= left || ball.x >= right)) ||
      (!ball.vy && (ball.y <= top || ball.y >= bottom))) return null;

  const inX = ball.vx ? ((ball.vx > 0 ? left : right) - ball.x) / ball.vx : -Infinity;
  const outX = ball.vx ? ((ball.vx > 0 ? right : left) - ball.x) / ball.vx : Infinity;
  const inY = ball.vy ? ((ball.vy > 0 ? top : bottom) - ball.y) / ball.vy : -Infinity;
  const outY = ball.vy ? ((ball.vy > 0 ? bottom : top) - ball.y) / ball.vy : Infinity;
  const time = Math.max(inX, inY);
  if (time < 0 || time >= Math.min(outX, outY)) return null;
  return { time, x: inX >= inY, y: inY >= inX, brick };
}

function drawChamber(ctx, palette) {
  const { wall, ink, hot } = palette;
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = ink;
  ctx.globalAlpha = .22;
  for (let x = 16; x < WIDTH; x += 12) {
    for (let y = 23; y < PADDLE_Y - 4; y += 12) ctx.fillRect(x, y, 1, 1);
  }
  for (let x = 16; x < WIDTH - 16; x += 12) {
    ctx.fillRect(x, 229, 5, 2);
    ctx.fillRect(x + 2, 231, 5, 2);
  }
  ctx.globalAlpha = 1;
  ctx.fillRect(SIDE - 2, CEILING - 2, WIDTH - 2 * (SIDE - 2), 2);
  ctx.fillRect(SIDE - 2, CEILING, 2, 214);
  ctx.fillRect(WIDTH - SIDE, CEILING, 2, 214);
  ctx.fillStyle = hot;
  for (const x of [SIDE, WIDTH - SIDE - 14]) {
    ctx.fillRect(x, CEILING, 14, 2);
    ctx.fillRect(x, CEILING + 2, 2, 4);
  }
}

export default function mount(root, api) {
  const game = document.createElement('section');
  game.className = 'arcade-kiln';
  game.setAttribute('aria-label', 'Kiln Shift');
  game.innerHTML = `
    <style>
      .arcade-kiln { box-sizing:border-box; width:100%; max-width:620px; margin-inline:auto; border:2px solid var(--display-bevel-dark,#555);
        color:var(--display-fg,#fff); background:var(--display-bg,#0000a8); }
      .arcade-kiln .kiln-header, .arcade-kiln .kiln-controls {
        display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap;
        gap:.35rem 1rem; padding:.45rem .65rem;
        color:var(--display-panel-text,#000); background:var(--display-panel,#bbb); }
      .arcade-kiln .kiln-stage { padding:.35rem .65rem; border-bottom:1px solid var(--display-border,#aaa); }
      .arcade-kiln canvas { display:block; width:100%; height:auto; touch-action:none; image-rendering:pixelated; }
      .arcade-kiln .kiln-message { margin:0; padding:.4rem .65rem; }
      .arcade-kiln button { min-height:44px; min-width:88px; padding:.25rem .65rem; font:inherit;
        color:var(--display-panel-text,#000); background:var(--display-panel,#bbb); cursor:pointer;
        border:2px solid; border-color:var(--display-bevel-light,#fff) var(--display-bevel-dark,#555)
          var(--display-bevel-dark,#555) var(--display-bevel-light,#fff); }
      .arcade-kiln button[aria-disabled="true"] { cursor:default; }
      .arcade-kiln :is(button, canvas):focus-visible { outline:2px solid currentColor; outline-offset:-4px; }
    </style>
    <div class="kiln-header">
      <strong>KILN SHIFT</strong>
      <span>PTS <b data-kiln-score>0</b> · LIVES <b data-kiln-lives>3</b></span>
    </div>
    <div class="kiln-stage"><b data-kiln-stage></b> · <span data-kiln-left></span></div>
    <canvas width="${WIDTH}" height="${HEIGHT}" tabindex="0" data-arcade-autofocus
      aria-label="Kiln Shift playfield. Move with left or right arrow, A or D, or drag. Press Space to launch.">
      Kiln Shift requires a browser with canvas support.
    </canvas>
    <p class="kiln-message" role="status"></p>
    <div class="kiln-controls">
      <span>←/→ or A/D · Drag to steer</span>
      <button type="button">Launch</button>
    </div>
    <span hidden style="background:Canvas;color:CanvasText;forced-color-adjust:none"></span>`;
  root.append(game);

  const court = game.querySelector('canvas');
  const ctx = court.getContext('2d');
  const status = game.querySelector('[role="status"]');
  if (!ctx) {
    status.textContent = 'Playfield unavailable. This game needs canvas support.';
    game.querySelector('button').disabled = true;
    return { pause() {}, resume() {}, destroy: () => game.remove() };
  }

  const field = document.createElement('canvas');
  field.width = WIDTH;
  field.height = HEIGHT;
  const fieldCtx = field.getContext('2d');
  const launchButton = game.querySelector('button');
  const scoreText = game.querySelector('[data-kiln-score]');
  const livesText = game.querySelector('[data-kiln-lives]');
  const stageText = game.querySelector('[data-kiln-stage]');
  const leftText = game.querySelector('[data-kiln-left]');
  const forced = window.matchMedia('(forced-colors: active)');
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const keys = new Set();
  const ball = { x: 0, y: 0, vx: 0, vy: 0 };
  let paddle = WIDTH / 2;
  let pointer = null;
  let chamber = 0;
  let bricks = layBricks(chambers[0]);
  let lives = 3;
  let score = 0;
  let speed = chambers[0].speed;
  let phase = 'docked';
  let paused = false;
  let destroyed = false;
  let frame = null;
  let previousTime = null;
  let accumulator = 0;
  let message = 'Core docked. Press Space or Launch when ready.';
  let palette;

  function setMessage(text) {
    message = text;
    status.textContent = text;
  }

  function showHUD() {
    scoreText.textContent = score;
    livesText.textContent = lives;
    stageText.textContent = `${chamber + 1}/${chambers.length} ${chambers[chamber].name}`;
    leftText.textContent = `${bricks.length} ${bricks.length === 1 ? 'brick' : 'bricks'} left`;
    launchButton.setAttribute('aria-disabled', String(paused || phase !== 'docked'));
  }

  function paint() {
    ctx.drawImage(field, 0, 0);
    for (const brick of bricks) {
      const { x, y, hp } = brick;
      ctx.fillStyle = hp === 2 ? palette.hot : palette.ink;
      ctx.fillRect(x, y, BRICK_WIDTH, BRICK_HEIGHT);
      ctx.fillStyle = palette.wall;
      ctx.fillRect(x + 2, y + 7, BRICK_WIDTH - 4, 2);
      if (hp === 2) {
        ctx.fillRect(x + 4, y + 2, 4, 3);
        ctx.fillRect(x + BRICK_WIDTH - 8, y + 2, 4, 3);
      }
    }

    const deck = Math.round(paddle) - PADDLE_HALF;
    ctx.fillStyle = palette.hot;
    ctx.fillRect(deck, PADDLE_Y, PADDLE_HALF * 2, 4);
    ctx.fillRect(deck + 5, PADDLE_Y + 4, PADDLE_HALF * 2 - 10, 4);
    ctx.fillStyle = palette.wall;
    ctx.fillRect(deck + 20, PADDLE_Y + 2, 16, 2);

    if (phase === 'finished') return;
    const x = Math.round(ball.x);
    const y = Math.round(ball.y);
    ctx.fillStyle = palette.hot;
    ctx.fillRect(x - RADIUS, y - RADIUS, RADIUS * 2, RADIUS * 2);
    ctx.fillStyle = palette.wall;
    ctx.fillRect(x - 1, y - 1, 2, 2);
  }

  function updatePalette() {
    const styles = getComputedStyle(forced.matches ? game.lastElementChild : game);
    palette = {
      wall: styles.backgroundColor,
      ink: styles.color,
      hot: forced.matches ? styles.color : styles.getPropertyValue('--display-accent').trim() || '#fefe54'
    };
    drawChamber(fieldCtx, palette);
    paint();
  }

  function dock() {
    ball.x = paddle;
    ball.y = PADDLE_Y - RADIUS - 1;
    ball.vx = ball.vy = 0;
  }

  function movePaddle(position) {
    paddle = clamp(position, SIDE + PADDLE_HALF, WIDTH - SIDE - PADDLE_HALF);
    if (phase === 'docked') dock();
  }

  function requestFrame() {
    if (frame === null && !paused && !destroyed && (phase === 'live' || keys.size)) {
      frame = requestAnimationFrame(tick);
    }
  }

  function launch() {
    if (phase !== 'docked' || paused || destroyed) return;
    // Aim inward from the sides and alternate the angle near the middle.
    const direction = paddle === WIDTH / 2 ? (chamber + lives) % 2 * 2 - 1 : Math.sign(WIDTH / 2 - paddle);
    ball.vx = direction * speed * .31;
    ball.vy = -Math.sqrt(speed ** 2 - ball.vx ** 2);
    phase = 'live';
    setMessage('Core in play. Hit with the paddle edges to aim.');
    showHUD();
    api.sound('move');
    requestFrame();
  }

  function finish(won) {
    phase = 'finished';
    clearInput();
    setMessage(won ? `Kiln cleared! Final score: ${score}.` : `Shift over. Final score: ${score}.`);
    showHUD();
    api.sound(won ? 'win' : 'lose');
    api.finish({ score, won });
  }

  function miss() {
    lives -= 1;
    if (!lives) {
      finish(false);
      return;
    }
    phase = 'docked';
    speed = chambers[chamber].speed;
    movePaddle(WIDTH / 2);
    setMessage(`Core lost. ${lives} ${lives === 1 ? 'life' : 'lives'} left. Launch again.`);
    showHUD();
    api.sound('lose');
  }

  function hitBrick(brick) {
    brick.hp -= 1;
    if (brick.hp) {
      api.sound('hit');
      return;
    }
    bricks.splice(bricks.indexOf(brick), 1);
    score += 100;
    if (bricks.length === 0) score += 500;
    api.report({ score });
    if (bricks.length) {
      showHUD();
      api.sound('score');
    } else if (chamber + 1 === chambers.length) {
      finish(true);
    } else {
      chamber += 1;
      bricks = layBricks(chambers[chamber]);
      speed = chambers[chamber].speed;
      phase = 'docked';
      movePaddle(WIDTH / 2);
      const next = chamber === chambers.length - 1 ? 'Riveted bricks take two hits.' : 'Launch when ready.';
      setMessage(`Chamber cleared (+500). ${next}`);
      showHUD();
      api.sound('score');
    }
  }

  function bounceOffPaddle(center) {
    const offset = clamp((ball.x - center) / PADDLE_HALF, -1, 1);
    const direction = Math.sign(offset) || Math.sign(ball.vx) || 1;
    const angle = direction * Math.max(.14, Math.abs(offset) * .99);
    speed = Math.min(TOP_SPEED, speed + 7);
    ball.vx = speed * Math.sin(angle);
    ball.vy = -speed * Math.cos(angle);
    api.sound('hit');
  }

  function advanceBall(previousPaddle) {
    let remaining = STEP;
    while (remaining > 0 && phase === 'live') {
      const wallX = ball.vx < 0 ? SIDE + RADIUS : WIDTH - SIDE - RADIUS;
      const sideTime = ball.vx ? Math.max(0, (wallX - ball.x) / ball.vx) : Infinity;
      const ceilingY = CEILING + RADIUS;
      const roofTime = ball.vy < 0 ? Math.max(0, (ceilingY - ball.y) / ball.vy) : Infinity;
      const face = PADDLE_Y - RADIUS;
      const paddleTime = ball.vy > 0 && ball.y <= face ? (face - ball.y) / ball.vy : Infinity;
      let travel = Math.min(remaining, sideTime, roofTime, paddleTime);
      let impact = null;
      for (const brick of bricks) {
        const collision = sweepBrick(ball, brick);
        if (collision && collision.time <= travel) {
          travel = collision.time;
          impact = collision;
        }
      }
      ball.x += ball.vx * travel;
      ball.y += ball.vy * travel;
      remaining -= travel;

      if (impact) {
        if (impact.x) ball.vx = -ball.vx;
        if (impact.y) ball.vy = -ball.vy;
        hitBrick(impact.brick);
      }
      if (phase !== 'live') return;
      if (travel === sideTime) {
        ball.x = wallX;
        ball.vx = -ball.vx;
      }
      if (travel === roofTime) {
        ball.y = ceilingY;
        ball.vy = -ball.vy;
      }
      if (travel === paddleTime) {
        const center = previousPaddle + (paddle - previousPaddle) * (1 - remaining / STEP);
        if (Math.abs(ball.x - center) <= PADDLE_HALF + RADIUS) {
          ball.y = face;
          bounceOffPaddle(center);
        } else {
          // Cross the face once; sliding onto a ball below the deck cannot save it.
          ball.y = face + .001;
        }
      }
    }
    if (ball.y >= HEIGHT + RADIUS) miss();
  }

  function direction() {
    const left = keys.has('a') || keys.has('arrowleft');
    const right = keys.has('d') || keys.has('arrowright');
    return Number(right) - Number(left);
  }

  function tick(time) {
    frame = null;
    if (paused || destroyed || phase === 'finished') return;
    accumulator += Math.min(.05, (time - (previousTime ?? time)) / 1000);
    previousTime = time;
    while (accumulator >= STEP && !paused && !destroyed && phase !== 'finished') {
      accumulator -= STEP;
      const previousPaddle = paddle;
      movePaddle(paddle + direction() * PADDLE_SPEED * STEP);
      if (phase === 'live') advanceBall(previousPaddle);
    }
    paint();
    requestFrame();
    if (frame === null) {
      previousTime = null;
      accumulator = 0;
    }
  }

  function clearInput() {
    keys.clear();
    const id = pointer;
    pointer = null;
    if (id !== null && court.hasPointerCapture(id)) court.releasePointerCapture(id);
  }

  function stop() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = previousTime = null;
    accumulator = 0;
    clearInput();
  }

  function steerPointer(event) {
    const bounds = court.getBoundingClientRect();
    if (!bounds.width) return;
    movePaddle((event.clientX - bounds.left) * WIDTH / bounds.width);
    paint();
  }

  root.addEventListener('keydown', (event) => {
    if ((event.target !== court && event.target !== root) || paused || phase === 'finished' ||
        event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
        document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]:not([hidden]), .fancybox-wrap')) return;
    const key = event.key.toLowerCase();
    if (key !== ' ' && !movementKeys.has(key)) return;
    event.preventDefault();
    if (event.repeat) return;
    if (key === ' ') {
      launch();
    } else {
      keys.add(key);
      // A quick tap still nudges the carriage if released before the next frame.
      movePaddle(paddle + direction() * PADDLE_SPEED * STEP);
      paint();
      requestFrame();
    }
  }, options);
  root.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()), options);
  root.addEventListener('focusout', (event) => {
    if (event.relatedTarget !== court && event.relatedTarget !== root) clearInput();
  }, options);
  window.addEventListener('blur', clearInput, options);
  court.addEventListener('pointerdown', (event) => {
    if (paused || phase === 'finished' || pointer !== null || event.button !== 0) return;
    court.focus({ preventScroll: true });
    keys.clear();
    pointer = event.pointerId;
    court.setPointerCapture(pointer);
    steerPointer(event);
  }, options);
  court.addEventListener('pointermove', (event) => {
    if (event.pointerId === pointer) steerPointer(event);
  }, options);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    court.addEventListener(type, (event) => {
      if (event.pointerId === pointer) clearInput();
    }, options);
  }
  launchButton.addEventListener('click', () => {
    if (phase !== 'docked' || paused) return;
    court.focus({ preventScroll: true });
    launch();
  }, options);

  const displayObserver = new MutationObserver(updatePalette);
  displayObserver.observe(document.documentElement, { attributeFilter: ['data-display'] });
  forced.addEventListener('change', updatePalette, options);
  dock();
  showHUD();
  setMessage(message);
  updatePalette();

  return {
    pause() {
      if (paused || destroyed) return;
      paused = true;
      stop();
      if (phase !== 'finished') status.textContent = 'Kiln paused.';
      showHUD();
    },
    resume() {
      if (!paused || destroyed) return;
      paused = false;
      status.textContent = message;
      showHUD();
      requestFrame();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stop();
      listeners.abort();
      displayObserver.disconnect();
      game.remove();
    }
  };
}
