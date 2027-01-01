const WIDTH = 360;
const HEIGHT = 150;
const ROAD = 122;
const RIDER_X = 58;
const FISH_BONUS = 10;
const STEP = 1 / 120;
const JUMP_SPEED = 250;
const GRAVITY = 700;
const obstacles = [
  { type: 'cone', width: 16, height: 18 },
  { type: 'crate', width: 22, height: 20 },
  { type: 'barrier', width: 29, height: 23 },
  { type: 'bollards', width: 26, height: 14 }
];

function seasonalOutfit(now) {
  const month = now.getMonth() + 1;
  const day = now.getDate();
  if (month === 12) return 'santa';
  if (month === 10) return 'pumpkin';
  return {
    '1/1': 'party',
    '2/14': 'hearts',
    '3/17': 'top-hat',
    '4/1': 'glasses',
    '11/22': 'birthday'
  }[`${month}/${day}`];
}

export default function mount(root, api) {
  const game = document.createElement('div');
  game.style.cssText = 'width:100%;max-width:720px;margin-inline:auto;background:var(--display-panel,#bbb);color:var(--display-panel-text,#000);overflow-wrap:anywhere';
  game.innerHTML = `
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:.25rem .75rem;padding:.5rem .65rem">
      <strong>OTTER RUN</strong>
      <span data-distance>0 m · Fish 0</span>
    </div>
    <button type="button" data-arcade-autofocus aria-label="Jump on the Thames cycle path" aria-describedby="otter-run-controls"
      style="display:block;width:100%;padding:0;border:2px solid var(--display-panel-text,#000);outline-offset:-5px;cursor:pointer;background:var(--display-bg,#0000a8);touch-action:manipulation">
      <canvas width="${WIDTH}" height="${HEIGHT}" aria-hidden="true"
        style="display:block;width:100%;height:auto;image-rendering:pixelated"></canvas>
    </button>
    <p id="otter-run-controls" style="margin:0;padding:.5rem .65rem">Space / ↑ or tap the course to jump. Clear obstacles and catch fish (+10 m).</p>
    <p data-status role="status" style="margin:0;padding:0 .65rem .5rem">Jump to start riding.</p>`;
  root.append(game);

  const course = game.querySelector('button');
  const distanceLabel = game.querySelector('[data-distance]');
  const status = game.querySelector('[data-status]');
  const context = game.querySelector('canvas').getContext('2d');
  if (!context) {
    game.remove();
    throw new Error('Otter Run requires a 2D canvas.');
  }

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const forced = window.matchMedia('(forced-colors: active)');
  const lifetime = new AbortController();
  const { signal } = lifetime;
  const outfit = seasonalOutfit(new Date());
  let palette;
  let objects = [];
  let nextObstacle = 264;
  let obstacleCount = 0;
  let position = 0;
  let elevation = 0;
  let velocity = 0;
  let fish = 0;
  let score = 0;
  let started = false;
  let paused = false;
  let ended = false;
  let frame = null;
  let previousTime = null;
  let accumulator = 0;

  function rect(x, y, width, height, color) {
    context.fillStyle = color;
    context.fillRect(Math.round(x), Math.round(y), width, height);
  }

  function path(points, color, { fill = false, width = 1 } = {}) {
    context.beginPath();
    points.forEach(([x, y], index) => {
      if (index === 0) context.moveTo(Math.round(x), Math.round(y));
      else context.lineTo(Math.round(x), Math.round(y));
    });
    if (fill) {
      context.fillStyle = color;
      context.fill();
    } else {
      context.strokeStyle = color;
      context.lineWidth = width;
      context.stroke();
    }
  }

  function drawWestminster(x) {
    const { fg, bg } = palette;
    rect(x + 10, 57, 67, 22, fg);
    rect(x + 9, 76, 87, 3, fg);
    for (let column = x + 12; column < x + 76; column += 9) {
      rect(column, 53, 2, 8, fg);
      rect(column + 2, 62, 2, 10, bg);
    }
    path([[x + 74, 47], [x + 83, 28], [x + 92, 47]], fg, { fill: true });
    rect(x + 75, 46, 16, 32, fg);
    rect(x + 78, 48, 10, 10, bg);
    path([[x + 83, 49], [x + 83, 53], [x + 86, 55]], fg);
    rect(x + 82, 22, 2, 9, fg);
    rect(x + 81, 61, 4, 11, bg);
  }

  function drawEye(x) {
    const { fg } = palette;
    const y = 47;
    context.beginPath();
    context.arc(x, y, 26, 0, Math.PI * 2);
    context.strokeStyle = fg;
    context.lineWidth = 2;
    context.stroke();
    for (let step = 0; step < 12; step += 1) {
      const angle = step * Math.PI / 6;
      const podX = x + Math.cos(angle) * 27;
      const podY = y + Math.sin(angle) * 27;
      path([[x, y], [podX, podY]], fg);
      rect(podX - 2, podY - 1, 5, 3, fg);
    }
    path([[x - 13, 79], [x, y], [x + 13, 79]], fg, { width: 3 });
  }

  function drawBridge(x) {
    const { fg, bg } = palette;
    rect(x, 69, 115, 6, fg);
    path([[x, 68], [x + 25, 49], [x + 42, 59], [x + 72, 59], [x + 89, 49], [x + 115, 68]], fg);
    rect(x + 25, 56, 64, 3, fg);
    for (const tower of [x + 20, x + 84]) {
      rect(tower, 47, 12, 32, fg);
      rect(tower + 4, 56, 4, 7, bg);
      for (const turret of [tower - 2, tower + 8]) {
        path([[turret, 48], [turret + 3, 36], [turret + 6, 48]], fg, { fill: true });
      }
    }
  }

  function drawCourse() {
    const { bg, fg, accent, panel, ink } = palette;
    rect(0, 0, WIDTH, HEIGHT, bg);
    rect(15, 19, 16, 12, accent);
    rect(18, 16, 10, 18, accent);
    const skyline = motion.matches ? 0 : position * 0.35;
    const offset = skyline % 440;
    context.globalAlpha = 0.36;
    for (let x = -offset; x < WIDTH; x += 440) {
      drawWestminster(x + 40);
      drawEye(x + 182);
      drawBridge(x + 232);
    }
    context.globalAlpha = 1;
    rect(0, 79, WIDTH, 24, bg);
    rect(0, 79, WIDTH, 1, fg);
    context.globalAlpha = 0.38;
    for (let i = 0; i < 23; i += 1) {
      const x = (i * 37 - skyline * 0.4 % WIDTH + WIDTH) % WIDTH;
      rect(x, 84 + (i * 7) % 16, 9 + i % 12, 1, accent);
    }
    context.globalAlpha = 1;
    rect(0, 103, WIDTH, HEIGHT - 103, panel);
    rect(0, 103, WIDTH, 2, ink);
    rect(0, ROAD, WIDTH, 2, ink);
    rect(0, 142, WIDTH, 8, ink);
    const laneOffset = motion.matches ? 0 : position % 36;
    for (let x = -laneOffset; x < WIDTH; x += 36) rect(x, 133, 19, 1, ink);
  }

  function drawOutfit(x, y) {
    const { accent, cream, ink } = palette;
    switch (outfit) {
      case 'party':
      case 'birthday':
        path([[x - 5, y], [x + 1, y - 13], [x + 9, y]], ink, { fill: true });
        path([[x - 3, y - 1], [x + 1, y - 11], [x + 7, y - 1]], accent, { fill: true });
        rect(x, y - 14, 3, 3, cream);
        break;
      case 'santa':
        path([[x - 5, y - 1], [x - 2, y - 8], [x + 7, y - 11], [x + 12, y - 6], [x + 5, y - 6], [x + 6, y - 1]],
          forced.matches ? accent : '#b84445', { fill: true });
        rect(x - 5, y - 2, 12, 3, cream);
        rect(x + 10, y - 8, 4, 4, cream);
        break;
      case 'pumpkin':
        rect(x - 5, y - 7, 14, 8, forced.matches ? accent : '#df8c41');
        rect(x + 1, y - 10, 3, 3, ink);
        rect(x - 3, y - 5, 2, 2, ink);
        rect(x + 5, y - 5, 2, 2, ink);
        rect(x, y - 2, 4, 1, ink);
        break;
      case 'top-hat':
        rect(x - 3, y - 9, 10, 9, forced.matches ? accent : '#398a4c');
        rect(x - 3, y - 3, 10, 2, ink);
        rect(x - 6, y - 1, 16, 2, ink);
        break;
      case 'hearts':
      case 'glasses':
        path([[x, y + 4], [x + 9, y + 4]], ink);
        for (const lens of [x + 1, x + 6]) {
          rect(lens, y + 4, 4, 3, ink);
          if (outfit === 'hearts') rect(lens + 1, y + 7, 2, 1, ink);
        }
        if (outfit === 'glasses') rect(x + 6, y + 10, 7, 2, ink);
        break;
    }
  }

  function drawRider() {
    const { ink, accent, fg, panel, fur, cream } = palette;
    const x = RIDER_X;
    const y = ROAD - Math.round(elevation);
    const crank = motion.matches ? 1 : position / 5;
    for (const wheel of [x - 12, x + 14]) {
      path([[wheel - 7, y - 10], [wheel - 4, y - 14], [wheel + 4, y - 14],
        [wheel + 7, y - 10], [wheel + 7, y - 4], [wheel + 4, y],
        [wheel - 4, y], [wheel - 7, y - 4], [wheel - 7, y - 10]], ink, { width: 2 });
      const spoke = Math.cos(crank) * 5;
      const rise = Math.sin(crank) * 5;
      path([[wheel - spoke, y - 7 - rise], [wheel + spoke, y - 7 + rise]], ink);
    }
    const framePoints = [[x - 12, y - 7], [x - 5, y - 17], [x + 8, y - 16], [x + 1, y - 7],
      [x - 12, y - 7], [x + 1, y - 7], [x - 5, y - 17], [x - 6, y - 20]];
    const fork = [[x + 14, y - 7], [x + 8, y - 18], [x + 9, y - 23], [x + 14, y - 23]];
    path(framePoints, ink, { width: 4 });
    path(fork, ink, { width: 4 });
    path(framePoints, accent, { width: 2 });
    path(fork, accent, { width: 2 });
    const pedalX = Math.round(x + 1 + Math.cos(crank) * 4);
    const pedalY = Math.round(y - 7 + Math.sin(crank) * 4);
    path([[x - 5, y - 21], [x + 1, y - 14], [pedalX, pedalY]], ink, { width: 4 });
    path([[x - 5, y - 21], [x + 1, y - 14], [pedalX, pedalY - 1]], fur, { width: 2 });
    rect(pedalX - 2, pedalY, 5, 2, ink);

    const body = [[x - 7, y - 20], [x - 13, y - 18], [x - 21, y - 19], [x - 25, y - 24],
      [x - 16, y - 23], [x - 11, y - 27], [x - 8, y - 35], [x - 5, y - 38],
      [x + 6, y - 38], [x + 11, y - 33], [x + 13, y - 29], [x + 10, y - 25],
      [x + 2, y - 25], [x - 2, y - 20]];
    path(body, ink, { fill: true });
    path([[x - 7, y - 22], [x - 16, y - 20], [x - 22, y - 22], [x - 15, y - 21],
      [x - 9, y - 26], [x - 7, y - 34], [x - 4, y - 37], [x + 5, y - 37],
      [x + 10, y - 32], [x + 11, y - 29], [x + 9, y - 26], [x + 2, y - 26], [x - 3, y - 22]],
    fur, { fill: true });
    rect(x - 6, y - 40, 5, 5, ink);
    rect(x - 5, y - 39, 3, 3, fur);
    rect(x + 3, y - 31, 8, 5, cream);
    rect(x + 10, y - 32, 3, 3, ink);
    rect(x + 3, y - 35, 3, 3, ink);
    rect(x + 3, y - 35, 1, 1, fg);
    path([[x - 1, y - 29], [x + 4, y - 25], [x + 10, y - 24]], ink, { width: 4 });
    path([[x - 1, y - 29], [x + 4, y - 25], [x + 10, y - 24]], fur, { width: 2 });
    rect(x - 15, y - 8, 3, 2, panel);
    rect(x + 13, y - 8, 3, 2, panel);
    drawOutfit(x, y - 37);
  }

  function drawObject(object) {
    const { accent, ink, fg, bg, panel } = palette;
    const x = object.x - position;
    const y = ROAD - object.height;
    const w = object.width;
    if (object.type === 'fish') {
      const fishY = y - 28;
      path([[x, fishY + 3], [x + 5, fishY], [x + 10, fishY], [x + 13, fishY + 3],
        [x + 17, fishY], [x + 17, fishY + 8], [x + 13, fishY + 6], [x + 9, fishY + 9],
        [x + 4, fishY + 8], [x, fishY + 5]], accent, { fill: true });
      rect(x + 4, fishY + 3, 2, 2, forced.matches ? 'HighlightText' : bg);
    } else if (object.type === 'cone') {
      rect(x, ROAD - 3, w, 3, ink);
      path([[x + 2, ROAD - 3], [x + 6, y], [x + 10, y], [x + 14, ROAD - 3]], ink, { fill: true });
      rect(x + 6, y + 5, 4, 3, accent);
      rect(x + 5, y + 10, 6, 3, accent);
    } else if (object.type === 'crate') {
      rect(x, y, w, object.height, ink);
      rect(x + 2, y + 2, w - 4, object.height - 4, panel);
      path([[x + 2, y + 3], [x + w - 2, ROAD - 3]], ink, { width: 2 });
      path([[x + w - 2, y + 3], [x + 2, ROAD - 3]], ink, { width: 2 });
    } else if (object.type === 'barrier') {
      rect(x + 2, y + 1, 3, object.height - 1, ink);
      rect(x + w - 5, y + 1, 3, object.height - 1, ink);
      rect(x, y, w, 10, ink);
      for (let stripe = x + 3; stripe < x + w - 5; stripe += 8) {
        path([[stripe, y + 8], [stripe + 4, y + 2]], accent, { width: 2 });
      }
    } else {
      for (const post of [x + 2, x + w - 10]) {
        rect(post, y + 3, 8, object.height - 3, ink);
        rect(post + 1, y, 6, 4, ink);
        rect(post + 2, y + 5, 4, 3, fg);
      }
    }
  }

  function render() {
    drawCourse();
    objects.forEach(drawObject);
    drawRider();
  }

  function refreshPalette() {
    const styles = getComputedStyle(course);
    const color = (name, fallback) => styles.getPropertyValue(`--display-${name}`).trim() || fallback;
    palette = forced.matches ? {
      bg: 'Canvas', fg: 'CanvasText', accent: 'Highlight', panel: 'Canvas',
      ink: 'CanvasText', fur: 'Canvas', cream: 'Canvas'
    } : {
      bg: color('bg', '#0000a8'), fg: color('fg', '#fff'), accent: color('accent', '#fefe54'),
      panel: color('panel', '#bbb'), ink: color('panel-text', '#000'), fur: '#9a5d35', cream: '#f5c58e'
    };
    render();
  }

  function fillCourse() {
    while (nextObstacle - position < WIDTH + 30) {
      const obstacle = obstacleCount < obstacles.length
        ? obstacles[obstacleCount]
        : obstacles[Math.floor(Math.random() * obstacles.length)];
      objects.push({ ...obstacle, x: nextObstacle });
      // A fish sits above the obstacle's leading edge, on a normal clearing arc.
      if (obstacleCount % 3 === 0) {
        objects.push({ type: 'fish', width: 17, height: 24, x: nextObstacle - 6 });
      }
      obstacleCount += 1;
      nextObstacle += obstacle.width + 172 + Math.random() * 68;
    }
  }

  function update() {
    const speed = Math.min(208, 126 + position / 85);
    position += speed * STEP;
    if (elevation > 0 || velocity > 0) {
      elevation = Math.max(0, elevation + velocity * STEP);
      velocity = elevation ? velocity - GRAVITY * STEP : 0;
    }
    fillCourse();
    objects = objects.filter((object) => object.x + object.width > position);

    let hit = false;
    for (const object of objects) {
      const x = object.x - position;
      if (object.type === 'fish') {
        if (!object.caught && x < RIDER_X + 11 && x + object.width > RIDER_X - 4 && elevation > 12) {
          object.caught = true;
          fish += 1;
          api.sound('score');
        }
      } else if (x + 2 < RIDER_X + 11 && x + object.width - 2 > RIDER_X - 9
          && elevation < object.height - 4) {
        hit = true;
      }
    }
    objects = objects.filter((object) => !object.caught);

    const distance = Math.floor(position / 7) + fish * FISH_BONUS;
    if (distance !== score) {
      score = distance;
      distanceLabel.textContent = `${score} m · Fish ${fish}`;
      api.report({ score });
    }
    if (hit) {
      ended = true;
      course.setAttribute('aria-disabled', 'true');
      status.textContent = `Ride over at ${score} m. Restart for another ride.`;
      api.sound('hit');
      api.finish({ score, won: false });
    }
  }

  function schedule() {
    if (frame === null && started && !paused && !ended) frame = requestAnimationFrame(tick);
  }

  function tick(time) {
    frame = null;
    accumulator += previousTime === null ? STEP : Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    while (accumulator >= STEP && !ended && !paused) {
      update();
      accumulator -= STEP;
    }
    render();
    schedule();
  }

  function jump() {
    if (paused || ended || elevation || velocity) return;
    if (!started) {
      started = true;
      status.textContent = 'Ride in progress.';
    }
    velocity = JUMP_SPEED;
    api.sound('jump');
    schedule();
  }

  course.addEventListener('click', jump, { signal });
  root.addEventListener('keydown', (event) => {
    if (event.key !== ' ' && event.key !== 'ArrowUp') return;
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey
        || event.shiftKey || paused || ended) return;
    if (event.target !== course && event.target !== root) return;
    if (event.target.isContentEditable || document.querySelector('dialog[open], [aria-modal="true"]:not([hidden])')) return;
    event.preventDefault();
    if (!event.repeat) jump();
  }, { signal });

  function pause() {
    paused = true;
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    previousTime = null;
    accumulator = 0;
  }

  const display = new MutationObserver(refreshPalette);
  display.observe(document.documentElement, { attributeFilter: ['data-display'] });
  motion.addEventListener('change', render, { signal });
  forced.addEventListener('change', refreshPalette, { signal });
  fillCourse();
  refreshPalette();

  return {
    pause,
    resume() {
      paused = false;
      schedule();
    },
    destroy() {
      pause();
      lifetime.abort();
      display.disconnect();
      game.remove();
    }
  };
}
