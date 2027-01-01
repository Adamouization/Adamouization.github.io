const sectors = [
  { name: 'Intake', width: 11, height: 7, keys: 1 },
  { name: 'Relay', width: 13, height: 9, keys: 1 },
  { name: 'Deep shaft', width: 15, height: 11, keys: 2 }
];

const directions = [
  { name: 'North', arrow: '↑', key: 'w', arrowKey: 'arrowup', dx: 0, dy: -1 },
  { name: 'West', arrow: '←', key: 'a', arrowKey: 'arrowleft', dx: -1, dy: 0 },
  { name: 'South', arrow: '↓', key: 's', arrowKey: 'arrowdown', dx: 0, dy: 1 },
  { name: 'East', arrow: '→', key: 'd', arrowKey: 'arrowright', dx: 1, dy: 0 }
];
const keyboard = new Map(directions.flatMap(direction => [
  [direction.key, direction],
  [direction.arrowKey, direction]
]));
const glyphs = { rover: '@', key: 'K', locked: '×', hatch: 'E', trail: '·' };

function survey({ width, height, keys: keyCount }) {
  const start = width + 1;
  const floor = new Set([start]);
  const parents = new Map();
  const depths = new Map([[start, 0]]);
  const stack = [start];

  // Carve two tiles at a time, connecting only to untouched rooms.
  // Every passage therefore belongs to a single connected tree.
  while (stack.length) {
    const room = stack[stack.length - 1];
    const options = directions.flatMap(({ dx, dy }) => {
      const x = room % width + 2 * dx;
      const y = Math.floor(room / width) + 2 * dy;
      const next = y * width + x;
      return x > 0 && x < width - 1 && y > 0 && y < height - 1 && !floor.has(next) ? [next] : [];
    });
    if (!options.length) {
      stack.pop();
      continue;
    }
    const next = options[Math.floor(Math.random() * options.length)];
    floor.add((room + next) / 2);
    floor.add(next);
    parents.set(next, room);
    depths.set(next, depths.get(room) + 1);
    stack.push(next);
  }

  // Put the hatch on the east edge of the explored rooms, with at least
  // one room off the direct route for a key.
  const exitRoom = [...parents.keys()]
    .filter(room => room % width === width - 2 && depths.get(room) < depths.size - 1)
    .reduce((far, room) => depths.get(room) > depths.get(far) ? room : far);
  const exit = exitRoom + 1;
  floor.add(exit);
  const route = new Set([start]);
  for (let room = exitRoom; room !== start; room = parents.get(room)) route.add(room);

  const detours = new Map();
  // Parents were inserted before their children during carving.
  for (const [room, parent] of parents) {
    detours.set(room, route.has(room) ? 0 : (detours.get(parent) ?? 0) + 1);
  }
  const keys = new Set([...detours.keys()]
    .filter(room => room !== exitRoom)
    .sort((a, b) => detours.get(b) - detours.get(a))
    .slice(0, keyCount));
  return { floor, start, exit, keys };
}

export default function mount(root, api) {
  const game = document.createElement('section');
  game.className = 'arcade-switchback';
  game.setAttribute('aria-label', 'Switchback Survey');
  game.innerHTML = `
    <style>
      .arcade-switchback {
        --survey-line: var(--display-border, #bbb);
        --survey-floor: var(--display-recess, #000);
        --survey-wall: var(--display-surface, #2424a0);
        max-width: 520px;
        margin: auto;
        background: var(--display-bg, #0000a8);
        color: var(--display-fg, #fff);
        border: 2px solid var(--survey-line);
        font: 1em/1.35 monospace;
      }
      .arcade-switchback .survey-head, .arcade-switchback .survey-meter {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: .2em 1em;
        padding: .45em .65em;
      }
      .arcade-switchback .survey-head {
        background: var(--display-panel, #bbb);
        color: var(--display-panel-text, #000);
      }
      .arcade-switchback .survey-meter {
        border-bottom: 1px solid var(--survey-line);
      }
      .arcade-switchback .survey-meter b { color: var(--display-accent, #fefe54); }
      .arcade-switchback .survey-frame { padding: .6em; }
      .arcade-switchback .survey-chart {
        display: grid;
        grid-template-columns: repeat(var(--survey-columns), minmax(0, 1fr));
        border: 1px solid var(--survey-line);
        background: var(--survey-floor);
      }
      .arcade-switchback .survey-tile {
        display: grid;
        min-width: 0;
        aspect-ratio: 1;
        place-items: center;
        font-size: clamp(12px, 3.6vw, 20px);
        font-weight: bold;
        line-height: 1;
      }
      .arcade-switchback [data-tile="wall"] {
        background: var(--survey-wall);
        border: 1px solid var(--display-bevel-dark, #555);
      }
      .arcade-switchback [data-tile="trail"] { color: var(--display-muted, #bbb); }
      .arcade-switchback [data-tile="key"], .arcade-switchback [data-tile="hatch"] {
        color: var(--display-accent, #fefe54);
      }
      .arcade-switchback [data-tile="locked"], .arcade-switchback [data-tile="hatch"] {
        border: 1px dashed currentColor;
      }
      .arcade-switchback [data-tile="rover"] {
        background: var(--display-accent, #fefe54);
        color: var(--survey-floor);
        border-radius: 25%;
      }
      .arcade-switchback .survey-legend, .arcade-switchback .survey-log {
        margin: 0;
        padding: .35em .65em;
        overflow-wrap: anywhere;
      }
      .arcade-switchback .survey-log {
        min-height: 4.75em;
        border-block: 1px solid var(--survey-line);
        background: var(--display-surface, var(--survey-floor));
      }
      .arcade-switchback .survey-controls {
        display: flex;
        flex-wrap: wrap;
        gap: .6em 1em;
        align-items: center;
        justify-content: space-between;
        padding: 0 .65em .65em;
      }
      .arcade-switchback .survey-instructions { flex: 1 1 90px; }
      .arcade-switchback .survey-pad {
        display: grid;
        grid-template-columns: repeat(3, 44px);
        gap: 4px;
      }
      .arcade-switchback .survey-pad button {
        appearance: none;
        min-height: 44px;
        padding: 0;
        font: bold 1.25em monospace;
        color: var(--display-panel-text, #000);
        background: var(--display-panel, #bbb);
        border: 2px solid;
        border-color: var(--display-bevel-light, #fff) var(--display-bevel-dark, #555)
          var(--display-bevel-dark, #555) var(--display-bevel-light, #fff);
        cursor: pointer;
        touch-action: manipulation;
      }
      .arcade-switchback .survey-pad button:first-child { grid-column: 2; }
      .arcade-switchback .survey-pad button:nth-child(2) { grid-column: 1; }
      .arcade-switchback .survey-pad button[aria-disabled="true"] { cursor: default; }
      .arcade-switchback :is(.survey-chart, button):focus-visible {
        outline: 2px solid currentColor;
        outline-offset: 2px;
      }
      @media (forced-colors: active) {
        .arcade-switchback [data-tile="wall"] {
          forced-color-adjust: none;
          background: CanvasText;
          border-color: CanvasText;
        }
        .arcade-switchback [data-tile="rover"] {
          forced-color-adjust: none;
          background: Highlight;
          color: HighlightText;
        }
      }
    </style>
    <header class="survey-head"><strong>SWITCHBACK SURVEY</strong><span>ROVER LINK</span></header>
    <div class="survey-meter">
      <span data-sector></span>
      <span>KEYS <b data-keys></b> · MOVES <b data-moves>0</b></span>
    </div>
    <div class="survey-frame">
      <div class="survey-chart" role="group" tabindex="0" data-arcade-autofocus
        aria-label="Survey map. Move the rover with arrow keys or W A S D."></div>
    </div>
     <div class="survey-controls">
       <span class="survey-instructions">ARROWS/WASD<br>Keys open the hatch.</span>
       <div class="survey-pad" role="group" aria-label="Rover movement">
         ${directions.map(({ name, arrow }) => `<button type="button" aria-label="${name}">${arrow}</button>`).join('')}
       </div>
     </div>
     <p class="survey-legend">@ Rover · K Key · × Locked · E Open hatch</p>
     <p class="survey-log" role="status"></p>`;
  root.append(game);

  const chart = game.querySelector('.survey-chart');
  const sectorLabel = game.querySelector('[data-sector]');
  const keyLabel = game.querySelector('[data-keys]');
  const moveLabel = game.querySelector('[data-moves]');
  const log = game.querySelector('[role="status"]');
  const buttons = [...game.querySelectorAll('button')];
  let level = 0;
  let moves = 0;
  let paused = false;
  let finished = false;
  let needsFreshKey = false;
  let maze;
  let tiles;
  let rover;
  let visited;

  function destination({ dx, dy }) {
    return rover + dy * sectors[level].width + dx;
  }

  function drawTile(index) {
    let tile = 'floor';
    if (!maze.floor.has(index)) tile = 'wall';
    else if (index === rover) tile = 'rover';
    else if (maze.keys.has(index)) tile = 'key';
    else if (index === maze.exit) tile = maze.keys.size ? 'locked' : 'hatch';
    else if (visited.has(index)) tile = 'trail';
    tiles[index].dataset.tile = tile;
    tiles[index].textContent = glyphs[tile] ?? '';
  }

  function readout(message = '') {
    const { width, keys } = sectors[level];
    const lanes = directions.filter(direction => {
      const target = destination(direction);
      return maze.floor.has(target) && (target !== maze.exit || !maze.keys.size);
    }).map(({ name }) => name.toLowerCase());
    keyLabel.textContent = `${keys - maze.keys.size}/${keys}`;
    log.textContent = `${message ? `${message} ` : ''}Rover: column ${rover % width}, row ${Math.floor(rover / width)}. Open: ${lanes.join(', ')}.`;
  }

  function enterSector(message) {
    const sector = sectors[level];
    maze = survey(sector);
    rover = maze.start;
    visited = new Set([rover]);
    chart.style.setProperty('--survey-columns', sector.width);
    sectorLabel.textContent = `${level + 1}/${sectors.length} · ${sector.name}`;
    tiles = Array.from({ length: sector.width * sector.height }, () => {
      const tile = document.createElement('span');
      tile.className = 'survey-tile';
      tile.setAttribute('aria-hidden', 'true');
      return tile;
    });
    tiles.forEach((tile, index) => drawTile(index));
    chart.replaceChildren(...tiles);
    readout(message);
  }

  function step(direction) {
    if (paused || finished) return;
    const next = destination(direction);
    if (!maze.floor.has(next)) {
      api.sound('hit');
      readout(`${direction.name} wall.`);
      return;
    }
    if (next === maze.exit && maze.keys.size) {
      api.sound('hit');
      readout('Hatch locked. Collect all keys.');
      return;
    }

    const previous = rover;
    rover = next;
    visited.add(rover);
    moves += 1;
    moveLabel.textContent = moves;
    api.report({ score: moves });
    if (rover === maze.exit && level + 1 < sectors.length) {
      level += 1;
      needsFreshKey = true;
      api.sound('score');
      enterSector('Sector cleared.');
      return;
    }

    const foundKey = maze.keys.delete(rover);
    drawTile(previous);
    drawTile(rover);
    if (foundKey) drawTile(maze.exit);

    if (rover === maze.exit) {
      finished = true;
      buttons.forEach(button => button.setAttribute('aria-disabled', 'true'));
      log.textContent = `Survey complete. All ${sectors.length} sectors cleared in ${moves} moves.`;
      api.sound('win');
      api.finish({ score: moves, won: true });
      return;
    }
    api.sound(foundKey ? 'score' : 'move');
    readout(foundKey ? (maze.keys.size ? 'Key recovered.' : 'Key recovered. Hatch open.') : '');
  }

  function onKey(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
    const direction = keyboard.get(event.key.toLowerCase());
    if (!direction || paused || finished) return;
    event.preventDefault();
    if (needsFreshKey && event.repeat) return;
    needsFreshKey = false;
    step(direction);
  }

  game.addEventListener('keydown', onKey);
  buttons.forEach((button, index) => button.addEventListener('click', () => step(directions[index])));
  enterSector('Link ready.');

  return {
    pause() { paused = true; },
    resume() {
      paused = false;
      needsFreshKey = true;
    },
    destroy() {
      paused = true;
      game.remove();
    }
  };
}
