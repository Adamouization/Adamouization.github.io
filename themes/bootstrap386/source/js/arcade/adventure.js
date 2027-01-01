const rooms = {
  landing: {
    name: 'Ferry Landing',
    exits: { west: 'workshop', east: 'reedbed', north: 'tower' },
    art: '<path d="M0 22h32v-2H0zm62 2h34v2H62zM7 28h21v-1H7zm67-9h14v-1H74z"/><path d="M28 17h41l-7 11H34zm12-3h18v3H40zm8-8h2v8h-2zm2 0h11v5H50z"/>',
    inspect: { nori: '“Nobody casts off in river fog without the beacon,” says Nori. “There are shingle bars all the way to the far bank.”' }
  },
  workshop: {
    name: 'Lock Workshop',
    exits: { east: 'landing' },
    art: '<path d="M18 11 30 3h36l12 8zm5 2h50v15H23z"/><path class="reedbank-cut" d="M29 16h12v7H29zm23 0h12v12H52z"/><path d="M5 26h14v2H5zm74 0h12v2H79z"/>',
    inspect: { bench: 'The bench bears a greasy label: SLUICE SERVICE TOOLS. The vice is shaped for holding square shafts.' }
  },
  reedbed: {
    name: 'Sluice Reedbed',
    exits: { west: 'landing', north: 'hut' },
    art: '<path d="M12 7h2v14h-2zm-4 4h2v10H8zm8 4h2v6h-2zm66-6h2v12h-2zm-4 5h2v7h-2zm8-1h2v8h-2zM29 13h38v2H29zm3 5h32v2H32zm3 5h26v2H35zM0 26h23v2H0zm72 0h24v2H72z"/>',
    inspect: { sluice: 'A square socket on the winch turns the gate. It is just the size of a maintenance crank.' }
  },
  hut: {
    name: 'Signal Hut',
    exits: { south: 'reedbed' },
    art: '<path d="M27 5h42v23H27z"/><path class="reedbank-cut" d="M33 9h30v15H33z"/><path d="M37 13h10v2H37zm0 4h18v2H37zm0 4h13v1H37zM70 7h4v17h-4z"/>',
    inspect: { logbook: 'The logbook reads: “Test pattern: first what carries the ferry, then what grows at the water’s edge, last what shines above the fog.”' }
  },
  tower: {
    name: 'Beacon Tower',
    exits: { south: 'landing' },
    art: '<path d="M44 1h8v2h4v2H40V3h4zm-4 5h16v7H40zm3 8h10l4 14H39zM35 28h26v2H35z"/><path class="reedbank-cut" d="M44 7h8v5h-8z"/><path class="reedbank-beam" d="M13 3l22 4v3L13 6zm70 0v3l-22 4V7zm-71 13 23-5v2l-23 6zm71 0v7l-22-10v-2z"/>',
    inspect: { panel: 'There is one empty fuse slot and three signal keys: STAR, REED and WAVE. The tower wants a three-key test pattern from the signal hut. A wrong key resets the pattern.' }
  }
};

const items = { crank: 'maintenance crank', fuse: 'ceramic fuse' };
const signalPattern = ['wave', 'reed', 'star'];
const directions = { n: 'north', e: 'east', s: 'south', w: 'west' };
const verbs = {
  l: 'look', x: 'look', examine: 'look', read: 'look',
  i: 'inventory', inv: 'inventory', bag: 'inventory',
  g: 'go', walk: 'go', move: 'go', get: 'take', grab: 'take',
  fit: 'use', install: 'use', press: 'signal', key: 'signal',
  '?': 'help', h: 'hint', depart: 'launch', sail: 'launch'
};

const styles = `
  .reedbank {
    --reedbank-bg: var(--display-bg, #0000a8);
    --reedbank-ink: var(--display-fg, #fff);
    --reedbank-accent: var(--display-accent, #fefe54);
    --reedbank-panel: var(--display-panel, #bbb);
    --reedbank-panel-ink: var(--display-panel-text, #000);
    --reedbank-deep: var(--display-recess, #000);
    --reedbank-surface: var(--display-surface, #000078);
    --reedbank-edge: var(--display-border, #7f7fc7);
    box-sizing: border-box;
    max-width: 760px;
    width: 100%;
    min-width: 0;
    margin-inline: auto;
    border: 1px solid var(--reedbank-edge);
    background: var(--reedbank-bg);
    color: var(--reedbank-ink);
    font: 14px/1.45 monospace;
    text-shadow: none;
    overflow-wrap: anywhere;
  }
  .reedbank * { box-sizing: border-box; }
  .reedbank .reedbank-bar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 2px 14px;
    padding: 7px 10px;
    color: var(--reedbank-panel-ink);
    background: var(--reedbank-panel);
  }
  .reedbank .reedbank-layout {
    display: flex;
    flex-wrap: wrap;
    align-items: start;
    gap: 9px;
    padding: 9px;
  }
  .reedbank .reedbank-room { flex: 1 1 235px; min-width: 0; }
  .reedbank .reedbank-console { flex: 2 1 320px; min-width: 0; }
  .reedbank .reedbank-room, .reedbank .reedbank-console {
    border: 1px solid var(--reedbank-edge);
    padding: 8px;
    background: var(--reedbank-surface);
  }
  .reedbank h3 { margin: 6px 0; color: var(--reedbank-accent); font: bold 17px/1.3 monospace; }
  .reedbank p { margin: 6px 0; }
  .reedbank .reedbank-scene {
    display: block;
    width: 100%;
    height: 84px;
    background: var(--reedbank-deep);
    border: 1px solid var(--reedbank-edge);
    fill: var(--reedbank-accent);
  }
  .reedbank .reedbank-cut { fill: var(--reedbank-deep); }
  .reedbank .reedbank-beam { visibility: hidden; }
  .reedbank[data-lit] .reedbank-beam { visibility: visible; }
  .reedbank .reedbank-log {
    margin: 6px 0 0;
    max-height: 9em;
    padding: 4px 7px;
    overflow: auto;
    border-left: 2px solid var(--reedbank-edge);
    background: var(--reedbank-deep);
    scrollbar-color: var(--reedbank-edge) var(--reedbank-deep);
  }
  .reedbank .reedbank-log p { margin: 4px 0; }
  .reedbank .reedbank-log b { display: block; }
  .reedbank [data-response] { color: var(--reedbank-accent); }
  .reedbank .reedbank-prompt, .reedbank .reedbank-choices, .reedbank .reedbank-tools {
    display: flex;
    gap: 5px;
  }
  .reedbank .reedbank-choices, .reedbank .reedbank-tools { flex-wrap: wrap; }
  .reedbank .reedbank-prompt { align-items: center; }
  .reedbank .reedbank-prompt button { flex: none; }
  .reedbank .reedbank-tools { margin-top: 7px; padding-top: 7px; border-top: 1px dashed var(--reedbank-edge); }
  .reedbank button, .reedbank input {
    min-height: 44px;
    margin: 0;
    padding: 4px 7px;
    border: 1px solid var(--reedbank-edge);
    border-radius: 0;
    box-shadow: none;
    text-shadow: none;
    font: inherit;
  }
  .reedbank input {
    flex: 1 1 auto;
    min-width: 0;
    background: var(--reedbank-deep);
    color: var(--reedbank-ink);
    font-size: 16px;
  }
  .reedbank button {
    color: var(--reedbank-panel-ink);
    background: var(--reedbank-panel);
    border-color: var(--display-bevel-light, #fff) var(--display-bevel-dark, #555)
      var(--display-bevel-dark, #555) var(--display-bevel-light, #fff);
    cursor: pointer;
    touch-action: manipulation;
  }
  .reedbank button:active { border-style: inset; }
  .reedbank :focus-visible { outline: 2px dashed var(--reedbank-accent); outline-offset: 1px; }
  .reedbank [hidden] { display: none; }
  @media (forced-colors: active) {
    .reedbank .reedbank-scene { fill: CanvasText; background: Canvas; }
    .reedbank .reedbank-cut { fill: Canvas; }
    .reedbank :focus-visible { outline-color: Highlight; }
  }
`;

function parse(raw) {
  let [verb, ...words] = raw.toLowerCase().split(/\s+/);
  let object = words.join(' ').replace(/^the /, '');
  if (!object && Object.hasOwn(directions, verb)) return ['go', directions[verb]];
  if (!object && ['north', 'south', 'east', 'west'].includes(verb)) return ['go', verb];
  verb = Object.hasOwn(verbs, verb) ? verbs[verb] : verb;
  if (verb === 'go' && Object.hasOwn(directions, object)) object = directions[object];
  if (verb === 'use' && ['crank on sluice', 'crank on the sluice'].includes(object)) object = 'crank';
  if (verb === 'use' && ['fuse on panel', 'fuse on the panel'].includes(object)) object = 'fuse';
  const itemName = Object.keys(items).find(item => items[item] === object);
  return [verb, itemName || object];
}

export default function mount(root, api) {
  const element = document.createElement('div');
  element.className = 'reedbank';
  element.innerHTML = `
    <style>${styles}</style>
    <header class="reedbank-bar"><strong>REEDBANK // NIGHT WATCH</strong><span data-count>Commands: 0</span></header>
    <div class="reedbank-layout">
      <section class="reedbank-room" aria-label="Current room">
        <svg class="reedbank-scene" viewBox="0 0 96 30" shape-rendering="crispEdges" aria-hidden="true"></svg>
        <h3 data-room></h3>
        <p data-description></p>
        <p data-inventory></p>
      </section>
      <section class="reedbank-console" aria-label="Adventure console">
        <p data-response role="status" aria-atomic="true">The last ferry is waiting. Restore the beacon and bring the crew home.</p>
        <form class="reedbank-prompt">
          <span aria-hidden="true">&gt;</span>
          <input type="text" aria-label="Adventure command" data-arcade-autofocus maxlength="100"
            autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" placeholder="Type a command">
          <button type="submit">Send</button>
        </form>
        <h3 data-choices-label>Choices</h3>
        <div class="reedbank-choices"></div>
        <div class="reedbank-tools">
          <button type="button" data-command="look">Look</button>
          <button type="button" data-command="inventory">Inventory</button>
          <button type="button" data-command="hint">Hint</button>
          <button type="button" data-command="help">Help</button>
        </div>
        <h3>Transcript</h3>
        <div class="reedbank-log" role="region" aria-label="Command transcript" tabindex="0">
          <p data-empty>No commands entered yet.</p>
        </div>
      </section>
    </div>`;
  root.replaceChildren(element);
  const form = element.querySelector('form');
  const input = form.querySelector('input');
  const choices = element.querySelector('.reedbank-choices');
  const tools = element.querySelector('.reedbank-tools');
  const log = element.querySelector('.reedbank-log');
  const response = element.querySelector('[data-response]');
  const roomHeading = element.querySelector('[data-room]');
  const description = element.querySelector('[data-description]');
  const inventoryLabel = element.querySelector('[data-inventory]');
  const count = element.querySelector('[data-count]');
  const scene = element.querySelector('svg');
  const events = new AbortController();
  const inventory = new Set();
  const history = [];
  let historyIndex = 0;
  let draft = '';
  let place = 'landing';
  let lowered = false;
  let powered = false;
  let lit = false;
  let signalIndex = 0;
  let commands = 0;
  let finished = false;
  let paused = false;
  let destroyed = false;

  function roomDescription() {
    switch (place) {
      case 'landing':
        if (finished) return 'The crew is home. Nori hangs the ferry’s lantern on its hook and puts the kettle on.';
        if (lit) return 'The beacon cuts a bright channel through the fog. Nori has the ferry ready to launch.';
        return 'Nori, the ferry otter, waits beside the gangplank. Fog has swallowed the far bank.';
      case 'workshop':
        return inventory.has('crank')
          ? 'A peg over the tool bench stands empty. Someone stamped SLUICE on the wall.'
          : 'A maintenance crank hangs over a bench of neatly sorted river pebbles.';
      case 'reedbed':
        return lowered
          ? 'The drained channel has revealed stepping stones north to the signal hut.'
          : 'A flooded channel cuts off the signal hut to the north. A sluice winch rises from the reeds.';
      case 'hut':
        return powered || inventory.has('fuse')
          ? 'A dog-eared logbook sits open beside the empty fuse tin.'
          : 'A dog-eared logbook and a tin holding a spare ceramic fuse sit on the radio desk.';
      case 'tower':
        if (lit) return 'The lantern glass burns clear. Through the window you can see Nori waving at the landing.';
        if (powered) return `The panel hums. Signal test: ${signalIndex} of ${signalPattern.length} tones accepted.`;
        return 'The lamp is dark. The control panel is missing a fuse.';
    }
  }

  function pack() {
    return inventory.size ? Array.from(inventory, item => items[item]).join(', ') : 'empty';
  }

  function availableChoices() {
    const actions = Object.entries(rooms[place].exits).map(([direction, room]) =>
      [`go ${direction}`, `${direction[0].toUpperCase()}${direction.slice(1)}: ${rooms[room].name}`]
    );
    switch (place) {
      case 'landing':
        actions.push(['talk nori', 'Talk to Nori']);
        if (lit) actions.push(['launch', 'Launch ferry']);
        break;
      case 'workshop':
        if (!inventory.has('crank')) actions.push(['take crank', 'Take crank']);
        actions.push(['look bench', 'Inspect bench']);
        break;
      case 'reedbed':
        if (!lowered && inventory.has('crank')) actions.push(['use crank', 'Use crank']);
        actions.push(['look sluice', 'Inspect sluice']);
        break;
      case 'hut':
        if (!powered && !inventory.has('fuse')) actions.push(['take fuse', 'Take fuse']);
        actions.push(['read logbook', 'Read logbook']);
        break;
      case 'tower':
        if (!powered && inventory.has('fuse')) actions.push(['use fuse', 'Fit fuse']);
        if (powered && !lit) {
          actions.push(['signal star', 'Press STAR'], ['signal reed', 'Press REED'], ['signal wave', 'Press WAVE']);
        }
        actions.push(['look panel', 'Inspect panel']);
        break;
    }
    return actions;
  }

  function render() {
    const oldButtons = Array.from(choices.children);
    const active = document.activeElement;
    const activeIndex = oldButtons.indexOf(active);
    const actions = finished ? [] : availableChoices();
    element.toggleAttribute('data-lit', lit);
    roomHeading.textContent = finished ? 'Ferry safely home' : rooms[place].name;
    description.textContent = roomDescription();
    inventoryLabel.textContent = `Pack: ${pack()}.`;
    count.textContent = `Commands: ${commands}`;
    scene.innerHTML = rooms[place].art;

    if (finished && element.contains(active)) {
      roomHeading.tabIndex = -1;
      roomHeading.focus({ preventScroll: true });
    }
    if (oldButtons.length !== actions.length || actions.some(([command], index) =>
      oldButtons[index].dataset.command !== command
    )) {
      const buttons = actions.map(([command, label]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.command = command;
        button.textContent = label;
        return button;
      });
      choices.replaceChildren(...buttons);
      if (activeIndex !== -1 && buttons.length) {
        const replacement = buttons.find(button => button.dataset.command === active.dataset.command) ||
          buttons[Math.min(activeIndex, buttons.length - 1)];
        replacement.focus({ preventScroll: true });
      }
    }
    form.hidden = choices.hidden = tools.hidden = finished;
    element.querySelector('[data-choices-label]').hidden = finished;
  }

  function hint() {
    if (lit) return place === 'landing' ? 'The channel is clear. LAUNCH the ferry.' : 'Return to the landing and LAUNCH.';
    if (powered) {
      return place === 'tower'
        ? 'The logbook’s three answers are the river’s WAVE, the bank’s REED, and the sky’s STAR. Start with WAVE after a reset.'
        : 'The fuse is in. Head to the beacon tower and use the signal keys.';
    }
    if (inventory.has('fuse')) return 'Take the fuse to the beacon tower north of the landing, then USE FUSE.';
    if (lowered) {
      return place === 'hut'
        ? 'TAKE FUSE from the tin and READ LOGBOOK for the beacon’s test pattern.'
        : 'From the drained reedbed, go north across the stepping stones to the signal hut.';
    }
    if (inventory.has('crank')) return 'Head east of the landing to the reedbed and USE CRANK on the sluice.';
    return place === 'workshop' ? 'TAKE CRANK from the peg.' : 'The workshop west of the landing holds the tools for the sluice.';
  }

  function move(destination) {
    const exits = rooms[place].exits;
    const next = Object.hasOwn(exits, destination) ? exits[destination] : Object.values(exits).find(room =>
      room === destination || rooms[room].name.toLowerCase() === destination
    );
    if (!next) return { message: `Available exits: ${Object.keys(exits).join(', ')}.` };
    if (next === 'hut' && !lowered) return { message: 'The channel is too deep. Find a way to open the sluice first.' };
    place = next;
    return { message: `${rooms[place].name}. ${roomDescription()}`, effect: 'move' };
  }

  function take(object) {
    if (inventory.has(object)) return { message: 'You already have that in your pack.' };
    if ((object === 'crank' && place === 'workshop') || (object === 'fuse' && place === 'hut' && !powered)) {
      inventory.add(object);
      return { message: `You pack the ${items[object]}.`, effect: 'score' };
    }
    return { message: 'There is nothing by that name to take here.' };
  }

  function use(object) {
    if (object === 'crank' && place === 'reedbed' && lowered) return { message: 'The sluice is already open.' };
    if (object === 'fuse' && place === 'tower' && powered) return { message: 'The fuse is already fitted.' };
    if (!inventory.has(object)) return { message: 'That is not in your pack. Try INVENTORY.' };
    if (object === 'crank' && place === 'reedbed') {
      lowered = true;
      return { message: 'The winch clacks. Water drops away from a line of stepping stones leading north.', effect: 'score' };
    }
    if (object === 'fuse' && place === 'tower') {
      powered = true;
      inventory.delete(object);
      return { message: 'The fuse clicks into the socket. The panel is ready for its test pattern.', effect: 'score' };
    }
    return { message: 'That item has no use in this room.' };
  }

  function signal(symbol) {
    if (place !== 'tower') return { message: 'The signal keys are in the beacon tower.' };
    if (lit) return { message: 'The beacon is already lit.' };
    if (!powered) return { message: 'The keys are dead. The panel needs a fuse.' };
    if (!signalPattern.includes(symbol)) return { message: 'Choose a signal key: STAR, REED or WAVE.' };
    if (symbol !== signalPattern[signalIndex]) {
      signalIndex = 0;
      return { message: 'A low buzz rejects the pattern. Start again from tone one.', effect: 'hit' };
    }
    signalIndex += 1;
    if (signalIndex < signalPattern.length) {
      return { message: `Tone ${signalIndex} of ${signalPattern.length} accepted.`, effect: 'flag' };
    }
    lit = true;
    return { message: 'The lantern strikes a path through the fog. Return to Nori and launch the ferry.', effect: 'score' };
  }

  function interpret(raw) {
    const [verb, object] = parse(raw);
    const objects = rooms[place].inspect;
    switch (verb) {
      case 'go': return move(object);
      case 'take': return take(object);
      case 'use': return use(object);
      case 'signal': return signal(object);
      case 'look':
        if (!object) return { message: `${roomDescription()} Exits: ${Object.keys(rooms[place].exits).join(', ')}.` };
        return { message: Object.hasOwn(objects, object) ? objects[object] : 'There is nothing by that name to inspect here.' };
      case 'talk':
        if (place !== 'landing' || !['nori', 'to nori'].includes(object)) return { message: 'There is no one here by that name.' };
        return { message: lit ? '“Channel’s clear. Say LAUNCH and we’ll cast off.”' : objects.nori };
      case 'inventory': return { message: `Pack: ${pack()}.` };
      case 'hint': return { message: hint() };
      case 'help': return {
        message: 'Try GO WEST (or W), TAKE CRANK (GET), USE FUSE (FIT), LOOK PANEL (X), READ LOGBOOK, TALK NORI, SIGNAL WAVE (PRESS), INVENTORY (I), HINT or LAUNCH. Enter submits; ↑/↓ recall typed commands. Only travel, taking or using tools, signal key presses and launching count.'
      };
      case 'launch':
        if (place !== 'landing') return { message: 'The ferry is at the landing.' };
        if (!lit) return { message: 'Nori holds the mooring rope fast. Restore the beacon before casting off.' };
        finished = true;
        return {
          message: 'You cast off. Nori follows the beam past the shingle bars. On the far bank, three dripping otters step ashore. “Same shift tomorrow?” Nori asks. The crew is home.',
          effect: 'win'
        };
      default: return { message: 'Command not understood. Try HELP or pick one of the choices.' };
    }
  }

  function run(raw) {
    const { message, effect } = interpret(raw);
    if (effect) {
      commands += 1;
      api.sound(effect);
    }
    response.textContent = message;
    const entry = document.createElement('p');
    const entered = document.createElement('b');
    entered.textContent = `> ${raw}`;
    entry.append(entered, document.createTextNode(message));
    log.querySelector('[data-empty]')?.remove();
    log.append(entry);
    if (log.childElementCount > 60) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
    render();
    if (effect) api.report({ score: commands });
    if (finished) api.finish({ score: commands, won: true });
  }

  const canPlay = () => !paused && !finished && !destroyed;
  const eventOptions = { signal: events.signal };
  form.addEventListener('submit', event => {
    event.preventDefault();
    const raw = input.value.trim();
    if (!canPlay() || !raw) return;
    history.push(raw);
    if (history.length > 60) history.shift();
    historyIndex = history.length;
    draft = '';
    input.value = '';
    run(raw);
  }, eventOptions);

  input.addEventListener('keydown', event => {
    if (!canPlay() || event.isComposing || event.keyCode === 229 || event.altKey ||
        event.ctrlKey || event.metaKey || event.shiftKey || !history.length ||
        !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (historyIndex === history.length) draft = input.value;
    const step = event.key === 'ArrowUp' ? -1 : 1;
    historyIndex = Math.max(0, Math.min(history.length, historyIndex + step));
    input.value = history[historyIndex] ?? draft;
    input.setSelectionRange(input.value.length, input.value.length);
  }, eventOptions);

  element.addEventListener('click', event => {
    const button = event.target.closest('button[data-command]');
    if (button && canPlay()) run(button.dataset.command);
  }, eventOptions);

  render();
  api.report({ score: 0 });

  return {
    pause() { paused = true; },
    resume() { paused = false; },
    destroy() {
      destroyed = true;
      events.abort();
      element.remove();
    }
  };
}
