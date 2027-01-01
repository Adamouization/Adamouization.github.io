const WIDTH = 216;
const HEIGHT = 280;
const RELAY = 224;
const SHIP_Y = 253;
const ENEMY_HALF = 11;
const STEP = 1 / 120;

const dart = {
  points: 100,
  sprite: ['....+......', '..o+++.....', '.oo++++o...', '...+++++oo.', '.oo++++o...', '..o+++.....', '....+......']
};
const kite = {
  points: 150,
  sprite: ['..o.....o..', '.ooo...ooo.', 'oo.o+++o.oo', 'o..+++++..o', '....+++....', '...o...o...', '..o.....o..']
};
const core = {
  points: 250,
  sprite: ['....ooo....', '..oo+++oo..', '.oo+ooo+oo.', 'oo++o.o++oo', '.oo+ooo+oo.', '..oo+++oo..', '....ooo....']
};
const ship = [
  '.....+.....', '....+++....', '....+++....', '..o.o+o.o..', '.oooo+oooo.', 'ooooo+ooooo', 'ooo..+..ooo', '.o.......o.'
];
const types = { d: dart, k: kite, c: core };

const waves = [
  { name: 'Scouts', speed: 20, drop: 10, delay: 1.7, pattern: ['.kkk.', 'ddddd', '.ddd.'] },
  { name: 'Crosswind', speed: 28, drop: 12, delay: 1.28, pattern: ['k.c.k', 'dkkkd', '.d.d.'] },
  { name: 'Signal siege', speed: 36, drop: 14, delay: .94, pattern: ['.ckc.', 'kdddk', 'ddcdd'] }
];

const keys = {
  arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', ' ': 'fire'
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function makeFormation(pattern) {
  return pattern.flatMap((row, level) => Array.from(row, (symbol, column) => {
    const type = types[symbol];
    return type && { x: 48 + column * 30, y: 46 + level * 23, column, type, armor: type === core };
  }).filter(Boolean));
}

function drawSprite(ctx, sprite, x, y, ink, highlight) {
  const left = Math.round(x) - sprite[0].length;
  const top = Math.round(y) - sprite.length;
  sprite.forEach((row, line) => {
    for (let pixel = 0; pixel < row.length; pixel++) {
      if (row[pixel] === '.') continue;
      ctx.fillStyle = row[pixel] === 'o' ? ink : highlight;
      ctx.fillRect(left + 2 * pixel, top + 2 * line, 2, 2);
    }
  });
}

export default function mount(root, api) {
  const game = document.createElement('section');
  game.className = 'arcade-beacon';
  game.setAttribute('aria-label', 'Beacon Breakers');
  game.innerHTML = `
    <style>
      .arcade-beacon {
        box-sizing:border-box; width:100%; max-width:340px; margin-inline:auto;
        border:2px solid var(--display-bevel-dark,#555); background:var(--display-bg,#0000a8);
        color:var(--display-fg,#fff);
      }
      .arcade-beacon .beacon-hud {
        display:flex; flex-wrap:wrap; justify-content:space-between; gap:.2rem .65rem; padding:.35rem .55rem;
        color:var(--display-panel-text,#000); background:var(--display-panel,#bbb);
      }
      .arcade-beacon .beacon-wave { margin:0; padding:.3rem .55rem; }
      .arcade-beacon canvas {
        display:block; width:100%; height:auto; margin-inline:auto; image-rendering:pixelated;
        background:var(--display-recess,#000); color:var(--display-fg,#fff); touch-action:none;
      }
      @media (max-height:700px) {
        .arcade-beacon canvas { width:min(100%, 40svh); }
      }
      .arcade-beacon .beacon-caption { padding:.32rem .55rem; }
      .arcade-beacon .beacon-caption p { margin:0; }
      .arcade-beacon .beacon-hint { padding-top:.22rem; font-size:.9em; }
      .arcade-beacon .beacon-controls {
        display:grid; grid-template-columns:1fr 1fr 2fr; gap:4px; padding:4px;
      }
      .arcade-beacon button {
        appearance:none; min-width:0; min-height:44px; padding:.25em; cursor:pointer;
        font:inherit; color:var(--display-panel-text,#000); background:var(--display-panel,#bbb);
        border:2px solid; border-color:var(--display-bevel-light,#fff) var(--display-bevel-dark,#555)
          var(--display-bevel-dark,#555) var(--display-bevel-light,#fff);
        touch-action:none; user-select:none;
      }
      .arcade-beacon button:active {
        border-color:var(--display-bevel-dark,#555) var(--display-bevel-light,#fff)
          var(--display-bevel-light,#fff) var(--display-bevel-dark,#555);
      }
      .arcade-beacon :is(canvas,button):focus-visible { outline:2px solid currentColor; outline-offset:-4px; }
    </style>
    <div class="beacon-hud">
      <strong>BEACON BREAKERS</strong>
      <span>PTS <b data-points>0</b> · LIVES <b data-craft>3</b></span>
    </div>
    <p class="beacon-wave"><b data-wave></b> · <span data-hostiles></span></p>
    <canvas width="${WIDTH}" height="${HEIGHT}" tabindex="0" data-arcade-autofocus
      aria-label="Beacon Breakers playfield. Steer with left and right arrows or A and D. Hold Space to fire.">
      This game requires canvas support.
    </canvas>
    <div class="beacon-controls" aria-label="Flight controls" role="group">
      <button type="button" data-action="left" aria-label="Steer left">◄</button>
      <button type="button" data-action="right" aria-label="Steer right">►</button>
      <button type="button" data-action="fire">Pulse</button>
    </div>
    <div class="beacon-caption">
      <p role="status"></p>
      <p class="beacon-hint">←/→ or A/D to steer · Space to fire<br>Touch: drag to steer or hold a button</p>
    </div>
    <span hidden style="background:Canvas;color:CanvasText;forced-color-adjust:none"></span>`;
  root.append(game);

  const field = game.querySelector('canvas');
  const ctx = field.getContext('2d');
  const status = game.querySelector('[role="status"]');
  const buttons = game.querySelectorAll('button');
  if (!ctx) {
    status.textContent = 'Playfield unavailable. This game needs canvas support.';
    buttons.forEach(button => { button.disabled = true; });
    return { pause() {}, resume() {}, destroy: () => game.remove() };
  }

  const pointsText = game.querySelector('[data-points]');
  const craftText = game.querySelector('[data-craft]');
  const waveText = game.querySelector('[data-wave]');
  const hostilesText = game.querySelector('[data-hostiles]');
  const forced = window.matchMedia('(forced-colors: active)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const backdrop = document.createElement('canvas');
  backdrop.width = WIDTH;
  backdrop.height = HEIGHT;
  const scenery = backdrop.getContext('2d');
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const heldKeys = new Map();
  const heldPointers = new Map();
  const pulses = [];
  const bolts = [];
  const sparks = [];
  let drag = null;
  let stage = 0;
  let enemies = makeFormation(waves[stage].pattern);
  let phase = 'ready';
  let paused = false;
  let destroyed = false;
  let message = 'Stop three waves before they cross the relay line. Space or Pulse to begin.';
  let palette;
  let lives = 3;
  let score = 0;
  let shipX = WIDTH / 2;
  let shield = 0;
  let direction = 1;
  let offsetX = 0;
  let offsetY = 0;
  let fireDelay = 0;
  let raidDelay = 1.15;
  let raidTurn = 0;
  let frame = null;
  let previousTime = null;
  let accumulator = 0;

  function setMessage(text) {
    message = text;
    status.textContent = text;
  }

  function showHUD() {
    pointsText.textContent = score;
    craftText.textContent = lives;
    waveText.textContent = `${stage + 1}/${waves.length} ${waves[stage].name}`;
    hostilesText.textContent = `${enemies.length} left`;
  }

  function draw() {
    ctx.drawImage(backdrop, 0, 0);
    for (const enemy of enemies) {
      const x = enemy.x + offsetX;
      const y = enemy.y + offsetY;
      const ink = enemy.type === dart ? palette.dart : palette.kite;
      drawSprite(ctx, enemy.type.sprite, x, y, ink, palette.ink);
      if (enemy.armor) {
        ctx.fillStyle = palette.ink;
        ctx.fillRect(Math.round(x) - 7, y + 9, 15, 2);
      }
    }
    ctx.fillStyle = palette.pulse;
    for (const { x, y } of pulses) ctx.fillRect(Math.round(x) - 1, Math.round(y) - 5, 3, 10);
    ctx.fillStyle = palette.dart;
    for (const { x, y } of bolts) {
      ctx.fillRect(Math.round(x) - 2, Math.round(y) - 3, 5, 3);
      ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 5);
    }
    if (!reduced.matches) {
      ctx.fillStyle = palette.pulse;
      for (const { x, y, time } of sparks) {
        const span = Math.floor((.23 - time) * 36) + 2;
        ctx.fillRect(x - span, y, 2, 2);
        ctx.fillRect(x + span, y, 2, 2);
        ctx.fillRect(x, y - span, 2, 2);
        ctx.fillRect(x, y + span, 2, 2);
      }
    }
    if (lives) {
      drawSprite(ctx, ship, shipX, SHIP_Y, palette.ship, palette.pulse);
      if (shield > 0) {
        ctx.strokeStyle = palette.ink;
        ctx.strokeRect(Math.round(shipX) - 14.5, SHIP_Y - 10.5, 30, 21);
      }
    }
  }

  function refreshPalette() {
    const style = getComputedStyle(field);
    const system = getComputedStyle(game.lastElementChild);
    const color = (name, fallback) => style.getPropertyValue(name).trim() || fallback;
    const ink = forced.matches ? system.color : color('--display-fg', '#fff');
    const black = forced.matches ? system.backgroundColor : color('--display-recess', '#000');
    const accent = forced.matches ? ink : color('--display-accent', '#fefe54');
    const dos = !document.documentElement.dataset.display || document.documentElement.dataset.display === 'dos';
    palette = {
      ink,
      pulse: accent,
      dart: dos && !forced.matches ? '#ff80b8' : ink,
      kite: dos && !forced.matches ? '#c4a2ff' : accent,
      ship: dos && !forced.matches ? '#55ffff' : ink
    };
    scenery.fillStyle = black;
    scenery.fillRect(0, 0, WIDTH, HEIGHT);
    scenery.fillStyle = ink;
    scenery.globalAlpha = .28;
    for (let i = 0; i < 49; i++) {
      scenery.fillRect(8 + ((47 * i) % 201), 8 + ((67 * i) % 261), i % 7 === 0 ? 2 : 1, 1);
    }
    scenery.globalAlpha = .56;
    for (let x = 12; x <= WIDTH - 14; x += 8) scenery.fillRect(x, RELAY, 4, 2);
    scenery.fillRect(6, 8, 2, HEIGHT - 16);
    scenery.fillRect(WIDTH - 8, 8, 2, HEIGHT - 16);
    for (const x of [6, WIDTH - 20]) {
      scenery.fillRect(x, 8, 14, 2);
      scenery.fillRect(x, HEIGHT - 10, 14, 2);
    }
    scenery.font = '9px monospace';
    scenery.fillText('RELAY LINE', 13, RELAY + 12);
    scenery.globalAlpha = 1;
    draw();
  }

  function actions() {
    return new Set([...heldKeys.values(), ...heldPointers.values()]);
  }

  function clearInput() {
    heldKeys.clear();
    for (const id of heldPointers.keys()) {
      for (const button of buttons) {
        if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
      }
    }
    heldPointers.clear();
    const id = drag;
    drag = null;
    if (id !== null && field.hasPointerCapture(id)) field.releasePointerCapture(id);
  }

  function shoot() {
    pulses.push({ x: shipX, y: SHIP_Y - 12 });
    fireDelay = .18;
    api.sound('move');
  }

  function trigger() {
    if (phase === 'ready') {
      phase = 'running';
      setMessage(`${waves[stage].name} incoming. Keep the relay line clear.`);
    }
    if (fireDelay <= 0) shoot();
    draw();
    requestFrame();
  }

  function finish(won, text) {
    phase = 'finished';
    clearInput();
    setMessage(text);
    api.sound(won ? 'win' : 'lose');
    api.finish({ score, won });
  }

  function advanceWave() {
    score += 500;
    showHUD();
    api.report({ score });
    if (stage === waves.length - 1) {
      finish(true, 'Relay secured. All three formations cleared.');
      return;
    }
    phase = 'ready';
    stage++;
    enemies = makeFormation(waves[stage].pattern);
    direction = 1;
    offsetX = 0;
    offsetY = 0;
    fireDelay = 0;
    raidDelay = 1.15;
    raidTurn = 0;
    clearInput();
    showHUD();
    setMessage('Wave cleared. Release and press Space or Pulse for the next wave.');
  }

  function moveFormation(dt, wave) {
    const speed = wave.speed + Math.max(0, 7 - enemies.length) * 3.4;
    const edge = direction > 0 ? Math.max(...enemies.map(enemy => enemy.x)) : Math.min(...enemies.map(enemy => enemy.x));
    const limit = direction > 0 ? WIDTH - ENEMY_HALF - 9 : ENEMY_HALF + 9;
    offsetX += speed * direction * dt;
    if ((edge + offsetX - limit) * direction >= 0) {
      offsetX = limit - edge;
      offsetY += wave.drop;
      direction *= -1;
    }
  }

  function launchBolt(wave) {
    const front = new Map();
    for (const enemy of enemies) {
      if (!front.has(enemy.column) || front.get(enemy.column).y < enemy.y) front.set(enemy.column, enemy);
    }
    const shooters = Array.from(front.values());
    const shooter = shooters[raidTurn % shooters.length];
    const x = shooter.x + offsetX;
    const drift = stage ? clamp((shipX - x) * .31, -24, 24) : 0;
    bolts.push({ x, y: shooter.y + offsetY + 10, drift });
    raidTurn += 1;
    raidDelay = wave.delay;
  }

  function movePulses(dt) {
    for (let i = pulses.length - 1; i >= 0; i--) {
      const pulse = pulses[i];
      pulse.y -= 294 * dt;
      const target = enemies.findIndex(enemy => Math.abs(pulse.x - enemy.x - offsetX) <= ENEMY_HALF &&
        Math.abs(pulse.y - enemy.y - offsetY) <= 10);
      if (target === -1) {
        if (pulse.y < 3) pulses.splice(i, 1);
        continue;
      }
      pulses.splice(i, 1);
      const enemy = enemies[target];
      sparks.push({ x: Math.round(enemy.x + offsetX), y: enemy.y + offsetY, time: .23 });
      if (enemy.armor) {
        enemy.armor = false;
        api.sound('hit');
      } else {
        enemies.splice(target, 1);
        score += enemy.type.points;
        showHUD();
        api.report({ score });
        api.sound('score');
      }
    }
  }

  function moveBolts(dt) {
    for (let i = bolts.length - 1; i >= 0; i--) {
      const bolt = bolts[i];
      bolt.x += bolt.drift * dt;
      bolt.y += (96 + stage * 19) * dt;
      if (bolt.y > HEIGHT + 5) {
        bolts.splice(i, 1);
      } else if (Math.abs(bolt.x - shipX) <= 12 && Math.abs(bolt.y - SHIP_Y) <= 10) {
        bolts.splice(i, 1);
        if (shield > 0) continue;
        lives--;
        showHUD();
        if (!lives) {
          finish(false, 'Patrol lost. Choose Restart for another run.');
          return;
        }
        shield = 1.4;
        api.sound('hit');
        setMessage(`Craft hit. ${lives} ${lives === 1 ? 'life' : 'lives'} left; shield briefly active.`);
      }
    }
  }

  function step(dt, input) {
    const horizontal = Number(input.has('right')) - Number(input.has('left'));
    moveShip(horizontal * 132 * dt);
    if (phase !== 'running') return;

    const wave = waves[stage];
    shield = Math.max(0, shield - dt);
    fireDelay -= dt;
    raidDelay -= dt;
    if (input.has('fire') && fireDelay <= 0) shoot();
    for (let i = sparks.length - 1; i >= 0; i--) {
      sparks[i].time -= dt;
      if (sparks[i].time <= 0) sparks.splice(i, 1);
    }
    moveFormation(dt, wave);
    movePulses(dt);
    if (!enemies.length) {
      pulses.length = bolts.length = sparks.length = 0;
      advanceWave();
    } else if (enemies.some(enemy => enemy.y + offsetY + 9 >= RELAY)) {
      finish(false, 'The formation breached the relay line. Choose Restart to try again.');
    } else {
      if (raidDelay <= 0) launchBolt(wave);
      moveBolts(dt);
    }
  }

  function moveShip(offset) {
    shipX = clamp(shipX + offset, 19, WIDTH - 19);
  }

  function requestFrame() {
    if (frame === null) frame = requestAnimationFrame(tick);
  }

  function stopFrames() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = previousTime = null;
    accumulator = 0;
  }

  function tick(now) {
    frame = null;
    const input = actions();
    accumulator += previousTime === null ? STEP : Math.min(.07, (now - previousTime) / 1000);
    previousTime = now;
    while (accumulator >= STEP && phase !== 'finished') {
      const before = phase;
      step(STEP, input);
      accumulator -= STEP;
      if (phase !== before) break;
    }
    draw();
    if (phase === 'running' || (phase === 'ready' && (input.has('left') || input.has('right')))) requestFrame();
    else stopFrames();
  }

  function canInput() {
    return !paused && !destroyed && phase !== 'finished';
  }

  function engage(action) {
    if (action === 'fire') trigger();
    else requestFrame();
  }

  field.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (!Object.hasOwn(keys, key) || event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !canInput()) return;
    event.preventDefault();
    if (event.repeat || heldKeys.has(key)) return;
    const action = keys[key];
    heldKeys.set(key, action);
    if (action !== 'fire') {
      const input = actions();
      moveShip((Number(input.has('right')) - Number(input.has('left'))) * 3);
      draw();
    }
    engage(action);
  }, options);
  field.addEventListener('keyup', event => heldKeys.delete(event.key.toLowerCase()), options);
  field.addEventListener('blur', () => heldKeys.clear(), options);
  window.addEventListener('blur', clearInput, options);

  for (const button of buttons) {
    const { action } = button.dataset;
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !canInput()) return;
      if (event.pointerType !== 'mouse') event.preventDefault();
      button.setPointerCapture(event.pointerId);
      heldPointers.set(event.pointerId, action);
      if (action !== 'fire') {
        moveShip(action === 'left' ? -5 : 5);
        draw();
      }
      engage(action);
    }, options);
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(name, event => heldPointers.delete(event.pointerId), options);
    }
    button.addEventListener('click', event => {
      if (event.detail !== 0 || !canInput()) return;
      if (action === 'fire') trigger();
      else {
        moveShip(action === 'left' ? -12 : 12);
        draw();
      }
    }, options);
  }

  function steerTo(event) {
    const box = field.getBoundingClientRect();
    shipX = clamp((event.clientX - box.left) * WIDTH / box.width, 19, WIDTH - 19);
    draw();
  }

  field.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag !== null || !canInput()) return;
    field.focus({ preventScroll: true });
    drag = event.pointerId;
    field.setPointerCapture(drag);
    steerTo(event);
  }, options);
  field.addEventListener('pointermove', event => {
    if (event.pointerId === drag && canInput()) steerTo(event);
  }, options);
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    field.addEventListener(name, event => {
      if (event.pointerId === drag) drag = null;
    }, options);
  }

  const theme = new MutationObserver(refreshPalette);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-display'] });
  forced.addEventListener('change', refreshPalette, options);
  reduced.addEventListener('change', draw, options);
  showHUD();
  setMessage(message);
  refreshPalette();

  return {
    pause() {
      if (!canInput()) return;
      paused = true;
      clearInput();
      stopFrames();
      status.textContent = 'Paused.';
    },
    resume() {
      if (!paused || destroyed) return;
      paused = false;
      status.textContent = message;
      if (phase === 'running') requestFrame();
    },
    destroy() {
      destroyed = true;
      clearInput();
      stopFrames();
      listeners.abort();
      theme.disconnect();
      game.remove();
    }
  };
}
