const WIDTH = 384;
const HEIGHT = 224;
const MID = HEIGHT / 2;
const TOP = 8;
const BOTTOM = HEIGHT - TOP;
const BALL_RADIUS = 3;
const PLAYER_X = 18;
const CPU_X = WIDTH - PLAYER_X;
const PLAYER_HALF = 24;
const CPU_HALF = 20;
const TARGET_SCORE = 7;
const STEP = 1 / 120;
const SERVE_SPEED = 210;
const MAX_SPEED = 470;
const verticalKeys = { arrowup: -1, arrowdown: 1, w: -1, s: 1 };

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function movePaddle(y, target, speed, half) {
  const travel = speed * STEP;
  return clamp(y + clamp(target - y, -travel, travel), TOP + half, BOTTOM - half);
}

function drawField(ctx, palette) {
  const { bg, fg, accent } = palette;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // A quiet radio grid and twin antenna towers frame the active signal.
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = fg;
  for (let x = 32; x < WIDTH - 16; x += 16) {
    for (let y = 16; y < BOTTOM; y += 16) ctx.fillRect(x, y, 1, 1);
  }
  for (const x of [48, WIDTH - 48]) {
    ctx.fillRect(x - 1, 146, 2, 62);
    ctx.fillRect(x - 9, 204, 18, 4);
    for (let tier = 0; tier < 3; tier += 1) {
      const y = 148 - tier * 8;
      const span = 7 + tier * 6;
      ctx.fillRect(x - span, y, 3, 4);
      ctx.fillRect(x + span - 3, y, 3, 4);
      ctx.fillRect(x - span + 3, y - 2, (span - 3) * 2, 2);
    }
  }
  ctx.fillRect(WIDTH / 2 - 16, MID - 16, 32, 32);
  ctx.fillStyle = bg;
  ctx.globalAlpha = 1;
  ctx.fillRect(WIDTH / 2 - 14, MID - 14, 28, 28);

  ctx.fillStyle = accent;
  ctx.fillRect(0, TOP - 2, WIDTH, 2);
  ctx.fillRect(0, BOTTOM, WIDTH, 2);
  ctx.globalAlpha = 0.4;
  for (let y = TOP + 5; y < BOTTOM - 6; y += 10) {
    ctx.fillRect(WIDTH / 2 - 1, y, 2, 4);
  }
  ctx.globalAlpha = 1;
}

function drawPaddle(ctx, x, y, half, direction, color, inset) {
  const top = Math.round(y) - half;
  const edge = direction > 0 ? x - 6 : x;
  const rail = direction > 0 ? edge - 2 : edge + 6;
  ctx.fillStyle = color;
  ctx.fillRect(edge, top, 6, half * 2);
  ctx.fillRect(rail, top + 7, 2, half * 2 - 14);
  ctx.fillStyle = inset;
  for (let offset = 8; offset < half * 2 - 6; offset += 8) {
    ctx.fillRect(edge + 2, top + offset, 2, 2);
  }
}

export default function mount(root, api) {
  const game = document.createElement('section');
  game.setAttribute('aria-label', 'Relay Rally');
  game.style.cssText = 'width:100%;max-width:720px;margin-inline:auto;color:var(--display-fg,#fff);background:var(--display-bg,#0000a8)';
  game.innerHTML = `
    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:.25em 1em;padding:.5em .65em;background:var(--display-panel,#bbb);color:var(--display-panel-text,#000)">
      <strong>RELAY RALLY</strong>
      <span>YOU <b data-player>0</b> : <b data-cpu>0</b> CPU</span>
    </div>
    <canvas width="${WIDTH}" height="${HEIGHT}" tabindex="0" data-arcade-autofocus
      aria-label="Relay Rally court. You control the left paddle. First to 7 wins. Use W, S, up or down, or drag on the court."
      style="display:block;width:100%;height:auto;image-rendering:pixelated;touch-action:none;outline-offset:-3px">
      Relay Rally requires a browser with canvas support.
    </canvas>
    <p role="status" style="margin:0;padding:.4em .65em"></p>
    <p style="margin:0;padding:.4em .65em;background:var(--display-panel,#bbb);color:var(--display-panel-text,#000)">
      W/S or ↑/↓ · Tap or drag the court · First to ${TARGET_SCORE}
    </p>`;
  root.append(game);

  const court = game.querySelector('canvas');
  const ctx = court.getContext('2d');
  const status = game.querySelector('[role="status"]');
  if (!ctx) {
    status.textContent = 'The court could not load. Canvas is unavailable.';
    return { pause() {}, resume() {}, destroy: () => game.remove() };
  }

  const field = document.createElement('canvas');
  field.width = WIDTH;
  field.height = HEIGHT;
  const fieldCtx = field.getContext('2d');
  const playerScore = game.querySelector('[data-player]');
  const cpuScore = game.querySelector('[data-cpu]');
  const forcedColors = window.matchMedia('(forced-colors: active)');
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const keys = new Set();
  const ball = { x: WIDTH / 2, y: MID, vx: 0, vy: 0 };
  let player = MID;
  let cpu = MID;
  let cpuTarget = MID;
  let cpuWait = 0;
  let score = 0;
  let opponent = 0;
  let hits = 0;
  let speed = SERVE_SPEED;
  let phase = 'ready';
  let message = 'Signal ready. Move to serve.';
  let paused = false;
  let destroyed = false;
  let pointerId = null;
  let pointerY = null;
  let frame = 0;
  let previousTime = 0;
  let elapsed = 0;
  let palette;

  function paint() {
    ctx.drawImage(field, 0, 0);
    drawPaddle(ctx, PLAYER_X, player, PLAYER_HALF, 1, palette.accent, palette.bg);
    drawPaddle(ctx, CPU_X, cpu, CPU_HALF, -1, palette.fg, palette.bg);
    const x = Math.round(ball.x);
    const y = Math.round(ball.y);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(x - BALL_RADIUS, y - BALL_RADIUS, BALL_RADIUS * 2, BALL_RADIUS * 2);
    ctx.fillStyle = palette.bg;
    ctx.fillRect(x - 1, y - 1, 2, 2);
  }

  function updatePalette() {
    const styles = getComputedStyle(game);
    const fg = styles.color;
    palette = {
      bg: styles.backgroundColor,
      fg,
      accent: forcedColors.matches ? fg : styles.getPropertyValue('--display-accent').trim() || '#fefe54'
    };
    drawField(fieldCtx, palette);
    paint();
  }

  function setMessage(text) {
    message = text;
    status.textContent = text;
  }

  function serve() {
    if (phase !== 'ready') return;
    phase = 'rally';
    const point = score + opponent;
    // Alternate recipients. Six moderate diagonal angles keep opening shots readable.
    const slopes = [0.28, -0.32, -0.25, 0.28, -0.32, 0.25];
    const angle = slopes[point % slopes.length];
    ball.vx = Math.cos(angle) * speed * (point % 2 === 0 ? -1 : 1);
    ball.vy = Math.sin(angle) * speed;
    setMessage('Rally live. Aim with the end of your paddle.');
    api.sound('move');
    frame = requestAnimationFrame(tick);
  }

  function awardPoint(playerWon) {
    if (playerWon) score += 1;
    else opponent += 1;
    playerScore.textContent = score;
    cpuScore.textContent = opponent;

    if (score === TARGET_SCORE || opponent === TARGET_SCORE) {
      phase = 'finished';
      setMessage(playerWon ? `Match won, ${score}–${opponent}.` : `CPU wins, ${opponent}–${score}.`);
    } else {
      phase = 'ready';
      ball.x = WIDTH / 2;
      ball.y = MID;
      player = cpu = cpuTarget = MID;
      pointerY = null;
      cpuWait = hits = 0;
      speed = SERVE_SPEED;
      setMessage(`${playerWon ? 'Your point' : 'CPU point'}. ${score}–${opponent}. Move to serve.`);
    }
    api.report({ score, opponent });
    if (phase === 'finished') {
      api.sound(playerWon ? 'win' : 'lose');
      api.finish({ score, opponent, won: playerWon });
    } else {
      api.sound('score');
    }
  }

  function advanceBall() {
    let remaining = STEP;
    // Resolve the first wall or paddle-face crossing at its exact impact time.
    // A miss travels beyond that face, so it cannot be caught from behind.
    while (remaining > 0) {
      const toCpu = ball.vx > 0;
      const face = toCpu ? CPU_X - BALL_RADIUS : PLAYER_X + BALL_RADIUS;
      const towardFace = toCpu ? ball.x < face : ball.x > face;
      const paddleTime = towardFace ? (face - ball.x) / ball.vx : Infinity;
      const wall = ball.vy < 0 ? TOP + BALL_RADIUS : BOTTOM - BALL_RADIUS;
      const wallTime = ball.vy ? Math.max(0, (wall - ball.y) / ball.vy) : Infinity;
      const travel = Math.min(remaining, paddleTime, wallTime);
      ball.x += ball.vx * travel;
      ball.y += ball.vy * travel;
      remaining -= travel;

      if (travel === wallTime) {
        ball.y = wall;
        ball.vy = -ball.vy;
      }
      if (travel === paddleTime) {
        ball.x = face;
        const center = toCpu ? cpu : player;
        const half = toCpu ? CPU_HALF : PLAYER_HALF;
        const offset = ball.y - center;
        if (Math.abs(offset) <= half + BALL_RADIUS) {
          const angle = clamp(offset / half, -1, 1) * 0.94;
          speed = Math.min(MAX_SPEED, speed + 26);
          ball.vx = Math.cos(angle) * speed * (toCpu ? -1 : 1);
          ball.vy = Math.sin(angle) * speed;
          hits += 1;
          setMessage(`Returns: ${hits} · Signal speed: ${Math.round(speed / SERVE_SPEED * 100)}%`);
          api.sound('hit');
        }
      }
    }
    if (ball.x < -BALL_RADIUS) awardPoint(false);
    if (ball.x > WIDTH + BALL_RADIUS) awardPoint(true);
  }

  function step() {
    let direction = 0;
    for (const key of keys) direction += verticalKeys[key];
    const target = pointerY ?? player + direction * 400;
    player = movePaddle(player, target, 390, PLAYER_HALF);

    // The receiver reacts at intervals and follows the signal without predicting bounces.
    cpuWait -= STEP;
    if (cpuWait <= 0) {
      cpuTarget = ball.vx > 0 ? ball.y : MID;
      cpuWait = 0.16;
    }
    cpu = movePaddle(cpu, cpuTarget, 138, CPU_HALF);
    advanceBall();
  }

  function tick(time) {
    frame = 0;
    if (paused || destroyed || phase !== 'rally') return;
    if (!previousTime) previousTime = time;
    elapsed += Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    while (elapsed >= STEP && phase === 'rally' && !paused && !destroyed) {
      elapsed -= STEP;
      step();
    }
    paint();
    if (phase === 'rally' && !paused && !destroyed) frame = requestAnimationFrame(tick);
    else previousTime = elapsed = 0;
  }

  function clearPointer() {
    const id = pointerId;
    pointerId = null;
    if (id !== null && court.hasPointerCapture(id)) court.releasePointerCapture(id);
  }

  function clearInput() {
    keys.clear();
    pointerY = null;
    clearPointer();
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = previousTime = elapsed = 0;
    clearInput();
  }

  function setPointer(event) {
    const bounds = court.getBoundingClientRect();
    pointerY = (event.clientY - bounds.top) * HEIGHT / bounds.height;
  }

  root.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (
      (event.target !== root && event.target !== court) || paused || phase === 'finished' ||
      event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
      !Object.hasOwn(verticalKeys, key) ||
      document.querySelector('dialog[open], .modal.in, [aria-modal="true"]:not([hidden]), .fancybox-wrap')
    ) return;
    event.preventDefault();
    if (event.repeat && phase === 'ready') return;
    pointerY = null;
    keys.add(key);
    serve();
  }, options);
  root.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
  }, options);
  root.addEventListener('focusout', (event) => {
    if (event.relatedTarget !== root && event.relatedTarget !== court) clearInput();
  }, options);
  window.addEventListener('blur', clearInput, options);

  court.addEventListener('pointerdown', (event) => {
    if (paused || phase === 'finished' || pointerId !== null || event.button !== 0) return;
    court.focus({ preventScroll: true });
    pointerId = event.pointerId;
    court.setPointerCapture(pointerId);
    setPointer(event);
    serve();
  }, options);
  court.addEventListener('pointermove', (event) => {
    if (pointerId === event.pointerId) setPointer(event);
  }, options);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    court.addEventListener(type, (event) => {
      if (pointerId !== event.pointerId) return;
      if (type !== 'pointerup') pointerY = null;
      clearPointer();
    }, options);
  }

  const displayObserver = new MutationObserver(updatePalette);
  displayObserver.observe(document.documentElement, { attributeFilter: ['data-display'] });
  forcedColors.addEventListener('change', updatePalette, options);
  setMessage(message);
  updatePalette();

  return {
    pause() {
      if (paused || destroyed) return;
      paused = true;
      stop();
      if (phase !== 'finished') status.textContent = 'Court paused.';
    },
    resume() {
      if (!paused || destroyed) return;
      paused = false;
      status.textContent = message;
      if (phase === 'rally') frame = requestAnimationFrame(tick);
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
