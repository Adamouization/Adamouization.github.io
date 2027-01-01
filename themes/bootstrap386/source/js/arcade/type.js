const ROUND_MS = 60_000;
const WIN_WPM = 20;

const prompts = [
  'dir reed\\*.txt /p',
  'type beacon.log',
  'cd \\relay\\north',
  'copy tide.dat a:\\',
  'echo relay 07 ready',
  'find "fog" watch.log',
  'tree c:\\beacons /f',
  'ren draft.txt shift.txt',
  'vol b:',
  'sort < ferries.txt',
  'dir docks\\map?.dat /w',
  'type a:\\night\\orders.txt',
  'md c:\\relay\\spare',
  'fc relay01.txt relay02.txt',
  'echo test 42 > signal.log',
  'label a: reedbank',
  'copy west.log east.log',
  'attrib +r lamps.dat',
  'prompt $p$g',
  'find /i "ebb" tides.txt',
  'more < crew-7.txt',
  'set shift=night',
  'dir c:\\charts\\*.map /o:n',
  'echo 12 lamps checked',
  'copy logs\\*.log a:\\watch',
  'type c:\\relay\\readme.txt',
  'fc dock-a.dat dock-b.dat',
  'cd ..\\signal',
  'sort /r < arrivals.txt',
  'dir \\archive\\logs /s',
  'echo fog watch > desk.txt',
  'attrib +h test-01.tmp',
  'tree b:\\stores /f',
  'ren relay8.tmp relay8.log',
  'find "clear" a:\\weather.log',
  'copy a:\\notes.txt b:\\notes.txt'
];

const keyboardRows = [
  'qwertyuiop', 'asdfghjkl', 'zxcvbnm',
  '1234567890', ':\\./-*?"<>', '+$='
];

const keyNames = {
  ' ': 'Space', Backspace: 'Backspace', Enter: 'Enter',
  ':': 'Colon', '\\': 'Backslash', '.': 'Period', '/': 'Slash',
  '-': 'Hyphen', '*': 'Asterisk', '?': 'Question mark', '"': 'Double quote',
  '<': 'Less than', '>': 'Greater than', '+': 'Plus', '$': 'Dollar sign', '=': 'Equals'
};

function titleForKey(key) {
  return keyNames[key] || key.toUpperCase();
}

export default function mount(root, api) {
  const panel = document.createElement('div');
  panel.className = 'prompt-relay';
  panel.innerHTML = `
    <style>
      .prompt-relay {
        min-width: 0;
        color: var(--arcade-fg, #fff);
        font-family: "Lucida Console", Monaco, monospace;
        font-size: 14px;
        line-height: 1.45;
      }
      .prompt-relay .relay-keys[hidden] { display: none; }
      .prompt-relay .relay-frame {
        border: 1px solid var(--arcade-line, #7f7fc7);
        background: var(--arcade-surface, #00007c);
      }
      .prompt-relay .relay-caption {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 3px 12px;
        padding: 5px 9px;
        background: var(--arcade-panel, #bbb);
        color: var(--arcade-panel-text, #000);
        font-size: 11px;
        font-weight: bold;
        letter-spacing: .06em;
      }
      .prompt-relay .relay-metrics {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        margin: 0;
        padding: 9px 2px;
        text-align: center;
      }
      .prompt-relay .relay-metrics > div + div { border-inline-start: 1px solid var(--arcade-line, #7f7fc7); }
      .prompt-relay .relay-metrics dt { font-size: 10px; font-weight: normal; }
      .prompt-relay .relay-metrics dd {
        margin: 0;
        color: var(--arcade-accent, #fefe54);
        font-size: clamp(17px, 4.5vw, 26px);
        font-weight: bold;
        font-variant-numeric: tabular-nums;
      }
      .prompt-relay .relay-bar {
        height: 5px;
        background: var(--arcade-bg, #0000a8);
        border-block: 1px solid var(--arcade-line, #7f7fc7);
      }
      .prompt-relay .relay-bar > span {
        display: block;
        height: 100%;
        background: var(--arcade-accent, #fefe54);
      }
      .prompt-relay .relay-console {
        padding: clamp(8px, 3vw, 20px);
        background: var(--arcade-bg, #0000a8);
        cursor: text;
      }
      .prompt-relay .relay-console:focus, .prompt-relay button:focus-visible {
        outline: 2px dashed var(--arcade-accent, #fefe54);
        outline-offset: -3px;
      }
      .prompt-relay .relay-card-meta {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 3px 10px;
        color: var(--arcade-muted, #c6c6f5);
        font-size: 11px;
        font-weight: bold;
        letter-spacing: .06em;
      }
      .prompt-relay .relay-prompt {
        margin: 7px 0 8px;
        color: var(--arcade-fg, #fff);
        font-size: clamp(16px, 3.8vw, 25px);
        line-height: 1.5;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        user-select: none;
      }
      .prompt-relay .relay-prefix { color: var(--arcade-muted, #c6c6f5); }
      .prompt-relay .relay-matched { text-decoration: underline; text-underline-offset: .2em; }
      .prompt-relay .relay-next {
        color: var(--arcade-bg, #0000a8);
        background: var(--arcade-accent, #fefe54);
        font-weight: bold;
      }
      .prompt-relay .relay-status {
        min-height: 2.9em;
        margin: 0;
        color: var(--arcade-accent, #fefe54);
        font-size: 12px;
      }
      .prompt-relay .relay-controls { display: grid; gap: 6px; margin-top: 8px; }
      .prompt-relay .relay-keys { display: grid; gap: 3px; }
      .prompt-relay .relay-key-row { display: flex; justify-content: center; gap: 2px; }
      .prompt-relay button {
        padding: 0 3px;
        border: 2px solid;
        border-color: var(--display-bevel-light, #fff) var(--display-bevel-dark, #555)
          var(--display-bevel-dark, #555) var(--display-bevel-light, #fff);
        border-radius: 0;
        background: var(--arcade-panel, #bbb);
        color: var(--arcade-panel-text, #000);
        font: inherit;
        font-size: 13px;
        touch-action: manipulation;
      }
      .prompt-relay button:active { border-style: inset; }
      .prompt-relay button:focus-visible {
        outline-color: currentColor;
        outline-offset: -4px;
      }
      .prompt-relay .relay-key {
        width: min(calc((100% - 18px) / 10), 52px);
        min-height: 40px;
      }
      .prompt-relay .relay-actions button { width: auto; min-height: 44px; flex: 1; }
      .prompt-relay .relay-toggle {
        min-height: 44px;
        padding-inline: 8px;
        justify-self: start;
      }
      .prompt-relay .relay-help {
        margin: 7px 0 0;
        color: var(--arcade-fg, #fff);
        font-size: 12px;
      }
      .prompt-relay .relay-sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      @media (forced-colors: active) {
        .prompt-relay .relay-next, .prompt-relay .relay-bar > span {
          forced-color-adjust: none;
          color: HighlightText;
          background: Highlight;
        }
      }
    </style>
    <div class="relay-frame">
      <div class="relay-caption"><span>RELAY // COPY DESK</span><span>SIMULATION · LOCAL</span></div>
      <dl class="relay-metrics">
        <div><dt>Time</dt><dd data-time>60s</dd></div>
        <div><dt>Net WPM</dt><dd data-wpm>0</dd></div>
        <div><dt>Accuracy</dt><dd data-accuracy>—</dd></div>
        <div><dt>Mistakes</dt><dd data-mistakes>0</dd></div>
      </dl>
      <div class="relay-bar" aria-hidden="true"><span></span></div>
      <div class="relay-console" role="group" aria-label="Typing console"
        aria-describedby="relay-help relay-command" tabindex="0" data-arcade-autofocus>
        <div class="relay-card-meta" aria-hidden="true"><span data-card></span><span data-state></span></div>
        <div class="relay-prompt" aria-hidden="true"><span class="relay-prefix">C:&gt; </span><span
          class="relay-matched"></span><span class="relay-next"></span><span class="relay-rest"></span></div>
        <span class="relay-sr" id="relay-command"></span>
        <p class="relay-status" role="status" aria-atomic="true"></p>
      </div>
    </div>
    <div class="relay-controls">
      <button class="relay-toggle" type="button" aria-controls="relay-keys" aria-expanded="false">Show touch keyboard</button>
      <div class="relay-keys" id="relay-keys" role="group" aria-label="Touch keyboard" hidden></div>
    </div>
    <p class="relay-help" id="relay-help">Copy the command after C:&gt; (case doesn’t matter). Enter sends it;
      Backspace rewinds. Each five matched characters after mistake penalties earn 1 net WPM.
      Aim for ${WIN_WPM} in 60 active seconds. Commands are never executed.</p>`;
  root.append(panel);

  const ui = {
    time: panel.querySelector('[data-time]'),
    score: panel.querySelector('[data-wpm]'),
    accuracy: panel.querySelector('[data-accuracy]'),
    mistakes: panel.querySelector('[data-mistakes]'),
    card: panel.querySelector('[data-card]'),
    state: panel.querySelector('[data-state]'),
    bar: panel.querySelector('.relay-bar > span'),
    console: panel.querySelector('.relay-console'),
    matched: panel.querySelector('.relay-matched'),
    next: panel.querySelector('.relay-next'),
    rest: panel.querySelector('.relay-rest'),
    command: panel.querySelector('#relay-command'),
    status: panel.querySelector('.relay-status'),
    keys: panel.querySelector('.relay-keys'),
    toggle: panel.querySelector('.relay-toggle')
  };
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  let state = 'ready';
  let lines = 0;
  let cursor = 0;
  let sentCharacters = 0;
  let correctStrokes = 0;
  let mistakes = 0;
  let elapsed = 0;
  let startedAt = null;
  let timer;
  let reportedScore;
  let beforePause;

  const prompt = () => prompts[lines % prompts.length];
  const score = () => Math.floor(Math.max(0, sentCharacters + cursor - mistakes) / 5);
  const remaining = () => Math.max(0, ROUND_MS - elapsed -
    (startedAt === null ? 0 : performance.now() - startedAt));

  function renderClock(left) {
    ui.time.textContent = `${Math.ceil(left / 1000)}s`;
    ui.bar.style.width = `${left / ROUND_MS * 100}%`;
  }

  function renderStats() {
    const result = score();
    const attempts = correctStrokes + mistakes;
    ui.score.textContent = String(result);
    ui.accuracy.textContent = attempts ? `${Math.round(correctStrokes / attempts * 100)}%` : '—';
    ui.mistakes.textContent = String(mistakes);
    if (result !== reportedScore) {
      reportedScore = result;
      api.report({ score: result });
    }
  }

  function renderPrompt() {
    const line = prompt();
    ui.card.textContent = `CARD ${String(lines + 1).padStart(2, '0')} / ${lines} SENT`;
    ui.command.textContent = line;
    ui.matched.textContent = line.slice(0, cursor);
    ui.next.textContent = line[cursor] ?? '';
    ui.rest.textContent = line.slice(cursor + 1);
  }

  function finish() {
    clearTimeout(timer);
    state = 'finished';
    startedAt = null;
    elapsed = ROUND_MS;
    renderClock(0);
    const result = score();
    const won = result >= WIN_WPM;
    ui.state.textContent = won ? 'TARGET MET' : 'TIME UP';
    ui.status.textContent = `${result} net WPM · ${lines} ${lines === 1 ? 'card' : 'cards'} sent. ` +
      (won ? 'Relay passed!' : `Target: ${WIN_WPM} WPM. Try again with Restart.`);
    api.sound(won ? 'win' : 'lose');
    api.finish({ score: result, won });
  }

  function tick() {
    const left = remaining();
    if (left === 0) {
      finish();
      return;
    }
    renderClock(left);
    timer = setTimeout(tick, left % 1000 || 1000);
  }

  function input(key) {
    if (state !== 'ready' && state !== 'running') return;
    if (state === 'running' && remaining() === 0) {
      finish();
      return;
    }

    const line = prompt();
    if (key === 'Backspace') {
      if (!cursor) return;
      cursor -= 1;
      ui.status.textContent = `Rewound. Next key: ${titleForKey(line[cursor])}.`;
    } else if (key === 'Enter') {
      if (cursor !== line.length) {
        ui.status.textContent = 'Finish copying the command before pressing Enter.';
        return;
      }
      lines += 1;
      sentCharacters += cursor;
      cursor = 0;
      ui.status.textContent = `Card sent. Next command: ${prompt()}`;
      api.sound('score');
    } else {
      if (state === 'ready') {
        state = 'running';
        startedAt = performance.now();
        ui.state.textContent = 'COPYING';
        tick();
      }
      if (key === line[cursor]) {
        cursor += 1;
        correctStrokes += 1;
        if (cursor === line.length) ui.status.textContent = 'Matched. Press Enter to send.';
        else if (ui.status.textContent !== 'Copy the highlighted character.') {
          ui.status.textContent = 'Copy the highlighted character.';
        }
      } else {
        mistakes += 1;
        const expected = titleForKey(line[cursor] ?? 'Enter');
        ui.status.textContent = `Mistake ${mistakes}: press ${expected} next.`;
        api.sound('hit');
      }
    }
    renderPrompt();
    renderStats();
  }

  function addKey(row, key) {
    const button = document.createElement('button');
    button.className = 'relay-key';
    button.type = 'button';
    button.textContent = key === ' ' ? 'Space' : key.length === 1 ? key.toUpperCase() : key;
    if (keyNames[key]) button.setAttribute('aria-label', titleForKey(key));
    button.addEventListener('click', () => input(key), options);
    row.append(button);
  }

  const pages = ['Letters', 'Numbers and symbols'].map((name, index) => {
    const page = document.createElement('div');
    page.className = 'relay-keys';
    page.setAttribute('role', 'group');
    page.setAttribute('aria-label', name);
    page.hidden = index !== 0;
    for (const keys of keyboardRows.slice(index * 3, index * 3 + 3)) {
      const row = document.createElement('div');
      row.className = 'relay-key-row';
      for (const key of keys) addKey(row, key);
      page.append(row);
    }
    ui.keys.append(page);
    return page;
  });
  const actions = document.createElement('div');
  actions.className = 'relay-key-row relay-actions';
  const mode = document.createElement('button');
  mode.type = 'button';
  mode.setAttribute('aria-label', 'Numbers and symbols');
  mode.setAttribute('aria-pressed', 'false');
  mode.textContent = '123+';
  mode.addEventListener('click', () => {
    const symbolsOpen = pages[1].hidden;
    pages[0].hidden = symbolsOpen;
    pages[1].hidden = !symbolsOpen;
    mode.setAttribute('aria-pressed', String(symbolsOpen));
    mode.textContent = symbolsOpen ? 'ABC' : '123+';
  }, options);
  actions.append(mode);
  for (const key of [' ', 'Backspace', 'Enter']) addKey(actions, key);
  ui.keys.append(actions);

  function showKeyboard(open) {
    ui.keys.hidden = !open;
    ui.toggle.setAttribute('aria-expanded', String(open));
    ui.toggle.textContent = `${open ? 'Hide' : 'Show'} touch keyboard`;
  }
  ui.toggle.addEventListener('click', () => showKeyboard(ui.keys.hidden), options);
  showKeyboard(matchMedia('(any-pointer: coarse)').matches);

  ui.console.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (state !== 'ready' && state !== 'running') return;
    const key = event.key;
    const printable = /^[ -~]$/.test(key);
    if (!printable && key !== 'Enter' && key !== 'Backspace') return;
    event.preventDefault();
    if (!event.repeat) input(printable ? key.toLowerCase() : key);
  }, options);

  ui.state.textContent = 'STANDBY';
  ui.status.textContent = 'Type a character to begin the 60-second round.';
  renderClock(ROUND_MS);
  renderPrompt();
  renderStats();

  return {
    pause() {
      if (state !== 'ready' && state !== 'running') return;
      beforePause = state;
      if (startedAt !== null) elapsed = ROUND_MS - remaining();
      startedAt = null;
      clearTimeout(timer);
      state = 'paused';
      ui.state.textContent = 'PAUSED';
      renderClock(ROUND_MS - elapsed);
    },
    resume() {
      if (state !== 'paused') return;
      state = beforePause;
      ui.state.textContent = state === 'ready' ? 'STANDBY' : 'COPYING';
      if (state === 'running') {
        startedAt = performance.now();
        tick();
      }
    },
    destroy() {
      clearTimeout(timer);
      state = 'destroyed';
      listeners.abort();
      panel.remove();
    }
  };
}
