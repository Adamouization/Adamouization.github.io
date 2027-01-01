const WIDTH = 320;
const HEIGHT = 180;
const ROUND_SECONDS = 60;
const GOAL = 600;
const WATERLINE = 61;
const DEPTHS = [89, 116, 143];
const DROP_SECONDS = .36;
const REEL_SECONDS = .32;
const SHAPES = {
  perch: [
    '.........o.......', '......ooooo......', '.....oaaaaboo....',
    'o...oaaabaaboo...', 'oo.oobaabaaawoo..', 'oobbaaaabaabdwoo.',
    'oo.oobaaaaaaww.o.', 'o....ooaaawwooo..', '.......ooooo.....'
  ],
  carp: [
    '........o.o.......', '.......ogogo......', '.....oogggggo.....',
    'o...ogggwggggoo...', 'oo.oggwgggbggwoo..', 'ogoggggggbgggdoo..',
    'oo.oggbggggggwoo..', 'o...ooggwwggooo...', '......oooooo......',
    '.........oo.......'
  ],
  tin: [
    '...oooooo...', '..orrrrrro..', '.orwoooorwo.', '.oroorroowo.',
    '.orwroorowo.', '.oroorroowo.', '.orwroorowo.', '.oroorroowo.',
    '.owrrwrrwwo.', '..oooooooo..'
  ]
};
const OTTER = [
  '...oo.......oo...', '..owooooooooowo..', '..oroaaaaaaooro..',
  '...oaaaaaaaaao...', '..oaaaaaaaaaaao..', '..oaadaaadaaaao..',
  '...oawwawwawao...', '...oawwdwwaao....', '....oawwawao.....',
  '...ooaaaarooo....', '..oarrararroao...', '..oaaaarraaoao...'
];
const POINTS = { perch: 100, carp: 300, tin: 0 };
const ART_COLORS = ['sky', 'haze', 'far', 'leaf', 'bank', 'soil', 'water', 'deep', 'ripple',
  'foam', 'outline', 'wood', 'fur', 'fish', 'gold', 'danger', 'ink'];
// Ordered from sky and shoreline through water, then the foreground sprites.
const PALETTES = {
  dos: '273461 574d78 342859 50675b 394742 303149 15526e 163755 27748d 97e1df 111c32 b96b4c c98050 90ded2 ffdd72 ff9074 0a111b',
  green: '183523 294c30 193b27 416743 34482a 262f20 164632 133127 256448 a1e8a3 0a1d15 52774a 80a76b 8fe296 d4ffb6 7bd375 061b10',
  amber: '493119 74522a 523622 87612c 63451e 4a2b19 503012 382414 754b20 f9d38a 241607 a36c33 b88143 f1bb70 ffed9d d6874b 1d1205',
  c64: '39316b 5f5492 382963 5b5087 474179 35305e 324684 282f69 5366a2 b9d7f1 201c45 927595 c398c4 99e4ed ffdfad f49ab6 160f37',
  mac: 'b9b9b9 dadada a3a3a3 888888 727272 535353 979797 737373 bbbbbb f2f2f2 292929 666666 a4a4a4 d7d7d7 f8f8f8 505050 171717',
  'absurd-city': '65cacc e6e8eb 499ba1 29787e 19585d 414754 002cca 171397 487ce3 fafbff 090b12 ed7900 cdd1d6 65cacc ffc224 ff7152 090b12',
  otter: '593a43 855658 5c3b47 716858 5b4b3e 4a322c 2b5762 26434c 417887 a5e2de 271c1f a26447 d69860 a5e2de ffd486 f69b81 1f1716'
};
const COLORS = Object.fromEntries(Object.entries(PALETTES).map(([mode, palette]) =>
  [mode, Object.fromEntries(palette.split(' ').map((hex, index) => [ART_COLORS[index], `#${hex}`]))]
));

const STYLE = `
  .reedline-game { box-sizing:border-box; width:100%; max-width:644px; margin-inline:auto;
    color:var(--display-fg,#fff); background:var(--display-recess,#10142b);
    border:2px solid var(--display-panel,#bbb); padding:clamp(4px,2vw,12px); }
  .reedline-game * { box-sizing:border-box; }
  .reedline-meter { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:4px;
    margin:0 0 6px; text-align:center; }
  .reedline-meter > div { border:1px solid var(--display-border,#a0a0ba); min-width:0;
    background:var(--display-surface,#282954); padding:3px 1px; }
  .reedline-meter dt { font-size:11px; letter-spacing:.06em; color:var(--display-muted,#dedee9); }
  .reedline-meter dd { font-size:clamp(13px,3vw,19px); margin:0; color:var(--display-accent,#fefe54); }
  .reedline-water { display:block; width:100%; height:auto; aspect-ratio:16/9; touch-action:none;
    image-rendering:pixelated; background:#15526e; border:1px solid var(--display-panel,#bbb); }
  .reedline-water:focus-visible, .reedline-controls button:focus-visible {
    outline:2px solid var(--display-accent,#fefe54); outline-offset:2px; }
  .reedline-controls { display:grid; grid-template-columns:1fr 1.4fr 1fr; gap:5px; margin-top:7px; }
  .reedline-controls button { min-width:0; min-height:44px; padding:3px; font:inherit;
    color:var(--display-panel-text,#000); background:var(--display-panel,#bbb); touch-action:manipulation;
    border:2px solid var(--display-bevel-dark,#555); border-color:var(--display-bevel-light,#fff)
      var(--display-bevel-dark,#555) var(--display-bevel-dark,#555) var(--display-bevel-light,#fff); }
  .reedline-controls button[data-action=cast] { background:var(--display-accent,#fefe54);
    color:var(--display-recess,#000); }
  :root[data-display=mac] .reedline-controls button[data-action=cast] { color:var(--display-surface,#fff); }
  .reedline-controls button:active { border-color:var(--display-bevel-dark,#555)
      var(--display-bevel-light,#fff) var(--display-bevel-light,#fff) var(--display-bevel-dark,#555); }
  .reedline-controls button:disabled { opacity:.65; }
  .reedline-note, .reedline-help { margin:6px 0 0; line-height:1.35; }
  .reedline-note { min-height:2.7em; color:var(--display-accent,#fefe54); }
  .reedline-help { font-size:12px; color:var(--display-muted,#dedee9); }
  @media (forced-colors:active) {
    .reedline-water { forced-color-adjust:none; border-color:CanvasText; }
    .reedline-water:focus-visible, .reedline-controls button:focus-visible { outline-color:Highlight; }
  }
`;

// A pixel is a whole drawing unit. The scene scales as a single raster.
function painter(context, colors) {
  return (color, x, y, width = 1, height = 1) => {
    context.fillStyle = colors[color];
    context.fillRect(Math.round(x), Math.round(y), width, height);
  };
}

function drawBank(pixel) {
  pixel('sky', 0, 0, WIDTH, 42);
  pixel('haze', 0, 21, WIDTH, 21);
  pixel('foam', 246, 8, 13, 3);
  pixel('foam', 243, 11, 19, 8);
  pixel('foam', 246, 19, 13, 3);
  for (const [x, y, width] of [[12, 13, 32], [47, 18, 19], [104, 9, 43], [147, 15, 17], [273, 14, 30]]) {
    pixel('haze', x, y, width, 2);
    pixel('haze', x + 5, y - 2, width - 11, 2);
  }
  for (let x = 0; x < WIDTH; x += 4) {
    const y = 24 + Math.round(4 * Math.sin(x / 21) + 3 * Math.cos(x / 37));
    pixel('far', x, y, 4, 43 - y);
    pixel('bank', x, 36 + (x * 7) % 5, 4, 11);
  }
  for (const [x, y] of [[12, 7], [30, 12], [58, 9], [80, 16], [181, 16], [200, 8], [218, 14], [291, 13], [306, 6]]) {
    pixel('soil', x, y + 8, 3, 36 - y);
    pixel('leaf', x, y, 3, 5);
    for (let tier = 1; tier <= 4; tier++) {
      pixel('bank', x - tier * 2, y + tier * 4, 3 + tier * 4, 4);
      pixel('leaf', x - tier * 2 + 1, y + tier * 4, tier * 2, 2);
    }
  }
  pixel('water', 0, 45, WIDTH, 115);
  pixel('ripple', 0, 45, WIDTH, 2);
  pixel('deep', 0, 103, WIDTH, 57);
  for (let x = 0; x < WIDTH; x += 8) {
    pixel('bank', x, 42, 8, 3 + x % 3);
    pixel('ripple', x + 1, 103, 5, 1);
  }
  for (let index = 0; index < 87; index++) {
    const x = (index * 109 + 19) % WIDTH;
    const y = 50 + (index * 61) % 112;
    pixel(index % 13 === 0 ? 'foam' : 'ripple', x, y, 2 + index * 3 % 11);
  }
  pixel('soil', 0, 163, WIDTH, 17);
  pixel('bank', 0, 169, WIDTH, 11);
  for (let x = 0; x < WIDTH; x += 4) {
    const y = 162 + Math.round(4 * Math.sin(x / 16) + 2 * Math.cos(x / 29));
    pixel('soil', x, y, 4, 169 - y);
    pixel(x % 3 === 0 ? 'leaf' : 'bank', x, y + 5, 4, 3);
    pixel('leaf', x + 2, 175 + x % 4, 2, 1);
  }
  for (const [x, top, lean] of [[5, 148, 1], [15, 140, -1], [24, 155, 1], [34, 150, -1],
    [100, 157, -1], [113, 153, 1], [231, 153, -1], [280, 148, -1], [292, 139, 1], [306, 147, -1]]) {
    pixel('bank', x, top + 4, 2, 176 - top);
    pixel('leaf', x + lean * 2, top, 2, 12);
    pixel('wood', x + lean * 2, top, 2, 5);
    pixel('leaf', x - 3, top + 17, 4, 2);
  }
}

function sprite(pixel, rows, colors, x, y, flip = false) {
  rows.forEach((row, rowIndex) => {
    for (let column = 0; column < row.length; column++) {
      const color = colors[row[column]];
      if (color) pixel(color, x + (flip ? row.length - 1 - column : column), y + rowIndex);
    }
  });
}

function drawSkiff(pixel, x) {
  pixel('outline', x - 20, 53, 40, 5);
  pixel('outline', x - 17, 58, 34, 5);
  pixel('outline', x - 13, 63, 26, 2);
  pixel('wood', x - 18, 55, 36, 3);
  pixel('fur', x - 15, 58, 30, 2);
  pixel('wood', x - 12, 60, 24, 2);
  pixel('gold', x + 12, 55, 3, 2);
  pixel('foam', x - 25, 65, 7);
  pixel('ripple', x + 15, 66, 12);
  sprite(pixel, OTTER, { o: 'outline', a: 'fur', w: 'foam', d: 'ink', r: 'wood' }, x - 8, 40);
  pixel('outline', x - 2, 53, 5, 3);
  pixel('gold', x - 1, 53, 3, 6);
  pixel('gold', x, 58, 1, 4);
}

function drawTarget(pixel, target, elapsed) {
  const x = positionAt(target, elapsed);
  const y = DEPTHS[target.lane];
  const rows = SHAPES[target.kind];
  sprite(pixel, rows, {
    o: 'outline', a: 'fish', b: 'ripple', w: 'foam', d: 'ink', r: 'danger', g: 'gold'
  }, x - Math.floor(rows[0].length / 2), y - 4, target.speed < 0 && target.kind !== 'tin');
  if (target.kind === 'carp') {
    pixel('gold', x - 12, y - 7, 3);
    pixel('gold', x - 11, y - 8, 1, 3);
  }
}

function positionAt(target, time) {
  return target.x + target.speed * (time - target.spawn);
}

// Staggered runs keep a few targets in view, with fixed opening fish for a fair start.
const OPENING = [
  { kind: 'perch', lane: 0, x: 157, speed: 27, spawn: 0 },
  { kind: 'tin', lane: 1, x: 45, speed: -25, spawn: 0 },
  { kind: 'carp', lane: 2, x: 257, speed: 34, spawn: 0 }
];
const PATTERNS = [
  ['perch', 'tin', 'perch', 'perch', 'carp', 'perch', 'tin'],
  ['perch', 'perch', 'carp', 'tin', 'perch', 'perch', 'tin'],
  ['tin', 'carp', 'perch', 'tin', 'perch', 'carp', 'perch']
];

export default function mount(root, api) {
  const style = document.createElement('style');
  style.textContent = STYLE;
  const game = document.createElement('section');
  game.className = 'reedline-game';
  game.setAttribute('aria-label', 'Reedline Angler');
  game.innerHTML = `
    <dl class="reedline-meter">
      <div><dt>TIME</dt><dd data-readout="time">60s</dd></div>
      <div><dt>POINTS</dt><dd data-readout="score">0 / ${GOAL}</dd></div>
      <div><dt>LIVES</dt><dd data-readout="lives">3 / 3</dd></div>
    </dl>
    <canvas class="reedline-water" width="${WIDTH}" height="${HEIGHT}" tabindex="0" data-arcade-autofocus
      aria-label="River. Left and Right to steer; Space to cast." aria-describedby="reedline-help">
      A pixel-art river with an otter in a skiff over three fishing depths.
    </canvas>
    <div class="reedline-controls">
      <button type="button" data-action="left" aria-label="Steer left">← Left</button>
      <button type="button" data-action="cast">Cast</button>
      <button type="button" data-action="right" aria-label="Steer right">Right →</button>
    </div>
    <p class="reedline-note" role="status" aria-atomic="true">Line ready. Cast to start the clock.</p>
    <p class="reedline-help" id="reedline-help">Reach ${GOAL} points and keep a life until time runs out. Perch +100 · Sparkling carp +300 · Crisscross tin −1 life.
      Aim ahead of the catch; the hook takes longer to reach deeper water. Use ←/→ or A/D and Space, or drag to steer and tap Cast.</p>`;

  const water = game.querySelector('canvas');
  const context = water.getContext('2d');
  const backdrop = document.createElement('canvas');
  backdrop.width = WIDTH;
  backdrop.height = HEIGHT;
  const bankContext = backdrop.getContext('2d');
  const note = game.querySelector('.reedline-note');
  const readouts = game.querySelectorAll('[data-readout]');
  const controls = game.querySelector('.reedline-controls');
  const buttons = controls.querySelectorAll('button');
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const forcedColors = window.matchMedia('(forced-colors: active)');
  const display = document.documentElement;
  const themeObserver = new MutationObserver(repaintPalette);
  const spawns = [1.35, 2.1, .85];
  const counts = [0, 0, 0];
  let targets = [...OPENING];
  let colors;
  let skiff = WIDTH / 2;
  let score = 0;
  let lives = 3;
  let elapsed = 0;
  let previousTime = 0;
  let lastSecond = ROUND_SECONDS;
  let frame = 0;
  let line = null;
  let pointer = null;
  let status = 'ready';
  let paused = false;

  function repaintPalette() {
    const mode = display.getAttribute('data-display');
    colors = COLORS[forcedColors.matches ? 'mac' : mode] || COLORS.dos;
    drawBank(painter(bankContext, colors));
    draw();
  }

  function draw() {
    context.drawImage(backdrop, 0, 0);
    const pixel = painter(context, colors);
    if (!reducedMotion.matches && status === 'running') {
      for (let i = 0; i < 12; i++) {
        pixel('ripple', (elapsed * 11 + i * 53) % WIDTH, 60 + (i * 13) % 100, 5 + i % 4);
      }
    }
    for (const target of targets) drawTarget(pixel, target, elapsed);
    if (line) {
      const age = elapsed - line.start;
      const travel = line.hookTime ?? DROP_SECONDS;
      const progress = age <= travel ? age / DROP_SECONDS :
        travel / DROP_SECONDS * Math.max(0, 1 - (age - travel) / REEL_SECONDS);
      const tip = Math.round(WATERLINE + progress * (DEPTHS[2] - WATERLINE));
      pixel('outline', skiff - 1, WATERLINE, 3, tip - WATERLINE + 1);
      pixel('foam', skiff, WATERLINE, 1, tip - WATERLINE + 1);
      pixel('gold', skiff - 2, tip - 1, 5, 3);
      if (line.caught) {
        drawTarget((color, x, y, width, height) => pixel(color, x, y - DEPTHS[line.caught.lane] + tip, width, height),
          { ...line.caught, x: skiff, speed: 0 }, elapsed);
      }
    } else if (status !== 'finished') {
      // A quiet dotted guide shows exactly where the line will fall.
      for (let y = 70; y <= DEPTHS[2] + 3; y += 7) pixel('foam', skiff, y, 1, 2);
    }
    drawSkiff(pixel, skiff);
  }

  function refreshReadouts() {
    const remaining = Math.ceil(ROUND_SECONDS - elapsed);
    if (lastSecond !== remaining) {
      lastSecond = remaining;
      readouts[0].textContent = `${remaining}s`;
    }
    readouts[1].textContent = `${score} / ${GOAL}`;
    readouts[2].textContent = `${lives} / 3`;
  }

  function finish() {
    status = 'finished';
    line = null;
    const won = lives > 0 && score >= GOAL;
    note.textContent = lives === 0 ? 'Out of lives. Watch for crisscross tins on the next run.' :
      won ? 'Catch landed! You beat the river.' : `Time's up. The target is ${GOAL} points.`;
    api.sound(won ? 'win' : 'lose');
    api.finish({ score, won });
    for (const button of buttons) button.disabled = true;
  }

  function spawnTargets() {
    for (let lane = 0; lane < DEPTHS.length; lane++) {
      while (spawns[lane] <= elapsed) {
        const index = counts[lane]++;
        const pattern = PATTERNS[lane];
        const direction = lane === 1 ? -1 : 1;
        const speed = 28 + (index % 3) * 4 + lane * 4;
        targets.push({
          kind: pattern[index % pattern.length], lane, speed: speed * direction,
          x: direction === 1 ? -10 : WIDTH + 10, spawn: spawns[lane]
        });
        spawns[lane] += [3.7, 4.15, 4.65][lane];
      }
    }
  }

  function advanceLine() {
    if (!line) return;
    while (!line.caught && line.nextDepth < DEPTHS.length) {
      const lane = line.nextDepth;
      const travel = DROP_SECONDS * (DEPTHS[lane] - WATERLINE) / (DEPTHS[2] - WATERLINE);
      const time = line.start + travel;
      if (time > elapsed) break;
      line.nextDepth++;
      const underHook = targets.filter(target =>
        target.lane === lane && target.spawn <= time && Math.abs(positionAt(target, time) - skiff) <= 8);
      if (underHook.length) {
        line.caught = underHook.reduce((nearest, target) =>
          Math.abs(positionAt(target, time) - skiff) < Math.abs(positionAt(nearest, time) - skiff) ? target : nearest);
        line.hookTime = travel;
        targets = targets.filter(target => target !== line.caught);
        if (line.caught.kind === 'tin') {
          lives--;
          note.textContent = `Snagged a tin! ${lives} ${lives === 1 ? 'life' : 'lives'} left.`;
          api.sound('hit');
        } else {
          const points = POINTS[line.caught.kind];
          score += points;
          note.textContent = `${line.caught.kind === 'carp' ? 'Golden carp' : 'Perch'}! +${points} points.`;
          api.report({ score });
          api.sound('score');
        }
        refreshReadouts();
      }
    }
    if (elapsed >= line.start + (line.hookTime ?? DROP_SECONDS) + REEL_SECONDS) {
      if (!line.caught) note.textContent = 'Empty hook. Lead a fish with the dotted guide.';
      line = null;
    }
  }

  function tick(now) {
    frame = 0;
    if (paused || status !== 'running') return;
    elapsed = Math.min(ROUND_SECONDS, elapsed + Math.max(0, now - previousTime) / 1000);
    previousTime = now;
    spawnTargets();
    advanceLine();
    targets = targets.filter(target => {
      const x = positionAt(target, elapsed);
      return x >= -12 && x <= WIDTH + 12;
    });
    if (Math.ceil(ROUND_SECONDS - elapsed) !== lastSecond) refreshReadouts();
    if (lives === 0 || elapsed >= ROUND_SECONDS) finish();
    draw();
    if (status === 'running') frame = requestAnimationFrame(tick);
  }

  function canAct() {
    return !paused && status !== 'finished' && status !== 'destroyed' && !line;
  }

  function move(x) {
    if (!canAct()) return;
    skiff = Math.max(20, Math.min(WIDTH - 20, Math.round(x)));
    draw();
  }

  function cast() {
    if (!canAct()) return;
    line = { start: elapsed, nextDepth: 0, caught: null, hookTime: null };
    note.textContent = 'Line away…';
    api.sound('flag');
    if (status === 'ready') {
      status = 'running';
      previousTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
    draw();
  }

  water.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
    const key = event.key.toLowerCase();
    if (key === 'arrowleft' || key === 'a') move(skiff - 10);
    else if (key === 'arrowright' || key === 'd') move(skiff + 10);
    else if (key === ' ') {
      if (!event.repeat) cast();
    } else return;
    event.preventDefault();
  }, options);

  function aim(event) {
    const rect = water.getBoundingClientRect();
    move((event.clientX - rect.left) * WIDTH / rect.width);
  }

  function releasePointer() {
    const id = pointer;
    pointer = null;
    if (id !== null && water.hasPointerCapture(id)) water.releasePointerCapture(id);
  }

  water.addEventListener('pointerdown', event => {
    if (!canAct() || pointer !== null || event.button !== 0) return;
    event.preventDefault();
    if (event.pointerType === 'mouse') water.focus({ preventScroll: true });
    pointer = event.pointerId;
    water.setPointerCapture(pointer);
    aim(event);
  }, options);
  water.addEventListener('pointermove', event => {
    if (pointer === event.pointerId) aim(event);
  }, options);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    water.addEventListener(type, event => {
      if (pointer === event.pointerId) releasePointer();
    }, options);
  }
  controls.addEventListener('click', event => {
    const action = event.target.closest('button')?.dataset.action;
    if (action === 'cast') cast();
    if (action === 'left') move(skiff - 10);
    if (action === 'right') move(skiff + 10);
  }, options);

  themeObserver.observe(display, { attributes: true, attributeFilter: ['data-display'] });
  forcedColors.addEventListener('change', repaintPalette, options);
  reducedMotion.addEventListener('change', draw, options);
  root.append(style, game);
  repaintPalette();
  api.report({ score });

  return {
    pause() {
      if (paused || status === 'finished' || status === 'destroyed') return;
      paused = true;
      cancelAnimationFrame(frame);
      frame = 0;
      releasePointer();
      for (const button of buttons) button.disabled = true;
    },
    resume() {
      if (!paused || status === 'destroyed') return;
      paused = false;
      for (const button of buttons) button.disabled = false;
      if (status === 'running') {
        previousTime = performance.now();
        frame = requestAnimationFrame(tick);
      }
    },
    destroy() {
      status = 'destroyed';
      cancelAnimationFrame(frame);
      releasePointer();
      themeObserver.disconnect();
      listeners.abort();
      game.remove();
      style.remove();
    }
  };
}
