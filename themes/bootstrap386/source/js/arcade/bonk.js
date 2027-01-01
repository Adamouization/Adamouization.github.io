const ROUND_MS = 30000;
const WIN_SCORE = 180;
const GAP_MS = 280;
const PACES = [
  { label: 'Ripple', visibleMs: 1150 },
  { label: 'Current', visibleMs: 950 },
  { label: 'Rapids', visibleMs: 750 }
];

// Pixel paths on a 32 × 22 grid: ears, face, whiskers, and two paws on the bank.
const OTTER = `<svg viewBox="0 0 32 22" shape-rendering="crispEdges" aria-hidden="true" focusable="false">
  <path fill="var(--bonk-ink)" d="M4 2h6v2h12V2h6v2h2v6h-2v8h2v4H2v-4h2v-8H2V4h2z"/>
  <path fill="var(--bonk-fur)" d="M4 4h5v3h3V6h8v1h3V4h5v5h-2v9h-2v2H8v-2H6V9H4z"/>
  <path fill="var(--bonk-shade)" d="M5 5h3v3H5zm19 0h3v3h-3zM7 13h2v5H7zm16 0h2v5h-2z"/>
  <path fill="var(--bonk-cream)" d="M10 14h4v-1h4v1h4v3h-2v2h-8v-2h-2zM5 19h5v2H4v-1h1zm17 0h5v1h1v1h-6z"/>
  <path fill="var(--bonk-ink)" d="M9 10h2v3H9zm12 0h2v3h-2zm-7 3h4v2h-1v2h-2v-2h-1z"/>
  <path fill="var(--bonk-cream)" d="M4 13h4v1H4zm-2 2h5v1H2zm22-2h4v1h-4zm1 2h5v1h-5z"/>
</svg>`;

const STYLES = `
  .retro-bonk {
    --bonk-bg: var(--arcade-bg, var(--display-bg, #0000a8));
    --bonk-fg: var(--arcade-fg, var(--display-fg, #fff));
    --bonk-panel: var(--arcade-panel, var(--display-panel, #bbb));
    --bonk-dark: var(--display-recess, #000);
    --bonk-surface: var(--arcade-surface, var(--display-surface, #00007c));
    --bonk-line: var(--arcade-line, var(--display-border, #7f7fc7));
    --bonk-accent: var(--arcade-accent, var(--display-accent, #fefe54));
    --bonk-gold: #ffd75c;
    width: 100%;
    max-width: 430px;
    margin-inline: auto;
    border: 2px solid var(--bonk-panel);
    background: var(--bonk-surface);
    color: var(--bonk-fg);
    font-size: 14px;
    box-sizing: border-box;
  }
  .retro-bonk * { box-sizing: border-box; }
  .retro-bonk .bonk-hud {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
    padding: 8px 3px;
    background: var(--bonk-panel);
    color: var(--display-panel-text, #000);
    text-align: center;
  }
  .retro-bonk .bonk-hud span, .retro-bonk .bonk-hud strong { display: block; }
  .retro-bonk .bonk-hud span { font-size: 11px; letter-spacing: .06em; }
  .retro-bonk .bonk-hud strong { font-size: 16px; }
  .retro-bonk .bonk-deck { padding: clamp(5px, 2.5vw, 12px); }
  .retro-bonk .bonk-help { margin: 0 0 8px; line-height: 1.4; }
  .retro-bonk .bonk-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: clamp(4px, 1.5vw, 8px);
    padding: clamp(4px, 1.5vw, 8px);
    border: 1px solid var(--bonk-line);
    background: var(--bonk-bg);
  }
  .retro-bonk .bonk-hole {
    --bonk-ink: #1d1017;
    --bonk-fur: #b67b53;
    --bonk-shade: #764737;
    --bonk-cream: #ffe1ac;
    position: relative;
    display: block;
    width: 100%;
    height: clamp(58px, 19vw, 96px);
    padding: 0;
    overflow: hidden;
    border: 2px solid var(--bonk-line);
    border-radius: 0;
    touch-action: manipulation;
    background: var(--bonk-dark);
    color: var(--bonk-fg);
    cursor: pointer;
    font: inherit;
  }
  .retro-bonk .bonk-hole:focus-visible, .retro-bonk .bonk-start:focus-visible {
    outline: 2px dashed var(--bonk-fg);
    outline-offset: 1px;
    z-index: 1;
  }
  .retro-bonk .bonk-key {
    position: absolute;
    inset: 2px auto auto 3px;
    z-index: 1;
    padding: 0 3px;
    border: 1px solid var(--bonk-line);
    background: var(--bonk-dark);
    color: var(--bonk-fg);
    font-size: 11px;
    line-height: 1.2;
  }
  .retro-bonk .bonk-water {
    position: absolute;
    inset: auto 12% 13%;
    height: 8px;
    border-bottom: 2px solid var(--bonk-line);
    background: linear-gradient(var(--bonk-line), var(--bonk-line)) 22% 0 / 28% 2px no-repeat;
  }
  .retro-bonk .bonk-hole svg {
    display: none;
    position: absolute;
    inset: auto 0 calc(13% + 2px);
    width: min(72%, 84px);
    height: 74%;
    margin-inline: auto;
  }
  .retro-bonk .bonk-hole[data-otter] {
    border-color: var(--bonk-accent);
    background: var(--bonk-surface);
  }
  .retro-bonk .bonk-hole[data-otter] svg {
    display: block;
    animation: reedbank-bonk-rise 100ms ease-out;
  }
  .retro-bonk .bonk-prize { display: none; }
  .retro-bonk .bonk-hole[data-otter="gold"] .bonk-prize {
    display: block;
    position: absolute;
    inset: 2px 2px auto auto;
    padding: 1px 3px;
    background: var(--bonk-gold);
    color: var(--bonk-ink);
    font-size: 10px;
    font-weight: bold;
    line-height: 1.1;
  }
  .retro-bonk .bonk-hole[data-otter="gold"] {
    --bonk-fur: var(--bonk-gold);
    --bonk-shade: #b97122;
    --bonk-cream: #fff4cf;
    border-color: var(--bonk-gold);
  }
  .retro-bonk .bonk-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
    margin-top: 8px;
  }
  .retro-bonk .bonk-start {
    min-height: 44px;
    padding: 5px 8px;
    touch-action: manipulation;
    border: 2px solid;
    border-color: var(--display-bevel-light, #fff) var(--display-bevel-dark, #555)
      var(--display-bevel-dark, #555) var(--display-bevel-light, #fff);
    border-radius: 0;
    background: var(--bonk-accent);
    color: var(--bonk-bg);
    font: inherit;
    cursor: pointer;
  }
  .retro-bonk .bonk-start[aria-disabled="true"] {
    background: var(--bonk-panel);
    color: var(--display-panel-text, #000);
    cursor: default;
  }
  .retro-bonk .bonk-message { flex: 1 1 12ch; margin: 0; }
  .retro-bonk .bonk-announce {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  :root:is([data-display="green"], [data-display="amber"], [data-display="c64"], [data-display="mac"], [data-display="absurd-city"])
  .retro-bonk .bonk-hole:not([data-otter="gold"]) {
    --bonk-ink: var(--display-panel-text);
    --bonk-fur: var(--display-panel);
    --bonk-shade: var(--display-bevel-dark);
    --bonk-cream: var(--display-bevel-light);
  }
  :root[data-display="green"] .retro-bonk { --bonk-gold: #e8ffab; }
  :root[data-display="amber"] .retro-bonk { --bonk-gold: #fff1a4; }
  :root[data-display="c64"] .retro-bonk { --bonk-gold: #ffe3a2; }
  :root[data-display="mac"] .retro-bonk { --bonk-gold: #fff; }
  :root[data-display="absurd-city"] .retro-bonk { --bonk-gold: var(--city-folder); }
  :root[data-display="mac"] .retro-bonk .bonk-hole[data-otter="gold"] {
    --bonk-shade: #898989;
    --bonk-cream: #ccc;
    border: 3px double var(--bonk-fg);
  }
  @keyframes reedbank-bonk-rise {
    from { transform: translateY(5px); }
  }
  @media (prefers-reduced-motion: reduce) {
    .retro-bonk .bonk-hole[data-otter] svg { animation: none; }
  }
  @media (forced-colors: active) {
    .retro-bonk .bonk-hole[data-otter] { border-color: Highlight; }
    .retro-bonk .bonk-hole[data-otter] svg { forced-color-adjust: none; }
    .retro-bonk .bonk-hole:focus-visible, .retro-bonk .bonk-start:focus-visible {
      outline-color: ButtonText;
    }
  }
`;

export default function mount(root, api) {
  root.innerHTML = `<style>${STYLES}</style>
    <section class="retro-bonk" aria-label="Reedbank Bonk">
      <div class="bonk-hud">
        <div><span>TIME</span><strong class="bonk-time">30s</strong></div>
        <div><span>POINTS</span><strong class="bonk-score">0</strong></div>
        <div><span>PACE</span><strong class="bonk-pace">Ripple</strong></div>
      </div>
      <div class="bonk-deck">
        <p class="bonk-help">Tap an otter or press its number (1–9) on the board.
          Brown +10, gold +40. Reach ${WIN_SCORE} points.</p>
        <div class="bonk-grid" role="group" aria-label="Nine reedbank holes">
          ${Array.from({ length: 9 }, (_, index) => {
            const number = index + 1;
            return `<button type="button" class="bonk-hole" tabindex="${index === 0 ? 0 : -1}"
              aria-label="Hole ${number}" aria-keyshortcuts="${number}">
              <span class="bonk-key" aria-hidden="true">${number}</span>
              <span class="bonk-water" aria-hidden="true"></span>${OTTER}
              <span class="bonk-prize" aria-hidden="true">GOLD</span>
            </button>`;
          }).join('')}
        </div>
        <div class="bonk-footer">
          <button class="bonk-start" type="button" data-arcade-autofocus>Start round</button>
          <p class="bonk-message">The bank is quiet.</p>
        </div>
        <div class="bonk-announce" role="status"></div>
      </div>
    </section>`;

  const game = root.querySelector('.retro-bonk');
  const board = game.querySelector('.bonk-grid');
  const holes = Array.from(board.children);
  const start = game.querySelector('.bonk-start');
  const clock = game.querySelector('.bonk-time');
  const points = game.querySelector('.bonk-score');
  const pace = game.querySelector('.bonk-pace');
  const message = game.querySelector('.bonk-message');
  const announce = game.querySelector('.bonk-announce');
  const events = new AbortController();
  const { signal } = events;
  const goldenAppearance = 10 + Math.floor(Math.random() * 5);

  let state = 'ready';
  let paused = false;
  let timer;
  let activeSince = 0;
  let elapsedBeforeResume = 0;
  let nextChange = 450;
  let shown = 0;
  let lastHole = -1;
  let target = null;
  let selected = 0;
  let score = 0;
  let lastMessage = message.textContent;

  function elapsed() {
    return elapsedBeforeResume + performance.now() - activeSince;
  }

  function feedback(text, speak = true) {
    lastMessage = text;
    message.textContent = text;
    if (speak) announce.textContent = text;
  }

  function paintTarget(visible) {
    if (!target) return;
    const { index, gold } = target;
    const hole = holes[index];
    if (visible) {
      hole.dataset.otter = gold ? 'gold' : 'brown';
      hole.setAttribute('aria-label', `Hole ${index + 1}: ${gold ? 'Golden otter' : 'Otter'}`);
    } else {
      delete hole.dataset.otter;
      hole.setAttribute('aria-label', `Hole ${index + 1}`);
    }
  }

  function finish() {
    state = 'finished';
    paintTarget(false);
    target = null;
    clock.textContent = '0s';
    start.textContent = 'Round over';
    const won = score >= WIN_SCORE;
    feedback(won ? `Quota met! ${score} points.` : `${score} points. Goal: ${WIN_SCORE}.`);
    api.sound(won ? 'win' : 'lose');
    api.finish({ score, won });
  }

  function tick() {
    clearTimeout(timer);
    if (state !== 'running' || paused) return;
    const activeMs = elapsed();
    if (activeMs >= ROUND_MS) {
      finish();
      return;
    }

    const nowPace = PACES[Math.floor(activeMs / 10000)];
    const secondsLeft = Math.ceil((ROUND_MS - activeMs) / 1000);
    const timeLabel = `${secondsLeft}s`;
    if (clock.textContent !== timeLabel) clock.textContent = timeLabel;
    if (pace.textContent !== nowPace.label) pace.textContent = nowPace.label;

    if (activeMs >= nextChange) {
      if (target) {
        paintTarget(false);
        target = null;
        feedback('Back under water.', false);
        nextChange = activeMs + GAP_MS;
      } else {
        // Draw from the other eight holes so the same hole never pops twice in a row.
        let index = Math.floor(Math.random() * (lastHole < 0 ? 9 : 8));
        if (lastHole >= 0 && index >= lastHole) index++;
        const gold = ++shown === goldenAppearance;
        target = { index, gold };
        lastHole = index;
        paintTarget(true);
        feedback(`${gold ? 'Golden otter' : 'Otter'} at ${index + 1}!`);
        nextChange = activeMs + nowPace.visibleMs;
      }
    }

    const nextSecond = ROUND_MS - (secondsLeft - 1) * 1000;
    const nextWake = Math.min(nextChange, nextSecond);
    timer = setTimeout(tick, Math.max(1, Math.ceil(nextWake - activeMs)));
  }

  function hit(index) {
    if (state !== 'running' || paused) return;
    const activeMs = elapsed();
    if (activeMs >= nextChange || activeMs >= ROUND_MS) {
      tick();
      return;
    }
    if (target?.index !== index) return;

    const earned = target.gold ? 40 : 10;
    paintTarget(false);
    target = null;
    score += earned;
    points.textContent = score;
    feedback(earned === 40 ? 'Golden bonk! +40' : 'Bonk! +10');
    api.sound('score');
    api.report({ score });
    // Keep the original spawn cadence even if the player hits immediately.
    nextChange += GAP_MS;
    tick();
  }

  start.addEventListener('click', () => {
    if (state !== 'ready' || paused) return;
    state = 'running';
    start.setAttribute('aria-disabled', 'true');
    start.textContent = 'In play';
    feedback('Watch the holes…');
    activeSince = performance.now();
    holes[selected].focus({ preventScroll: true });
    tick();
  }, { signal });

  for (const [index, hole] of holes.entries()) {
    hole.addEventListener('focus', () => {
      holes[selected].tabIndex = -1;
      selected = index;
      hole.tabIndex = 0;
    }, { signal });
    hole.addEventListener('click', () => {
      if (paused || state === 'finished') return;
      hole.focus({ preventScroll: true });
      hit(index);
    }, { signal });
  }

  board.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey ||
        event.metaKey || event.shiftKey) return;
    const { key, repeat } = event;
    if (/^[1-9]$/.test(key)) {
      event.preventDefault();
      if (!repeat) hit(Number(key) - 1);
      return;
    }
    if ((key === 'Enter' || key === ' ') && (repeat || paused)) event.preventDefault();
    if (paused) return;

    let next = selected;
    // Keep navigation within the current row or column and leave Tab to the browser.
    if (key === 'ArrowLeft' && selected % 3 > 0) next--;
    else if (key === 'ArrowRight' && selected % 3 < 2) next++;
    else if (key === 'ArrowUp' && selected >= 3) next -= 3;
    else if (key === 'ArrowDown' && selected < 6) next += 3;
    if (key.startsWith('Arrow')) event.preventDefault();
    if (next !== selected) holes[next].focus({ preventScroll: true });
  }, { signal });

  api.report({ score });

  return {
    pause() {
      if (paused || state === 'finished' || state === 'destroyed') return;
      paused = true;
      clearTimeout(timer);
      if (state === 'running') elapsedBeforeResume = elapsed();
      paintTarget(false);
      message.textContent = announce.textContent = 'Paused.';
    },
    resume() {
      if (!paused || state === 'destroyed') return;
      paused = false;
      message.textContent = lastMessage;
      announce.textContent = lastMessage;
      activeSince = performance.now();
      if (target && elapsedBeforeResume < Math.min(nextChange, ROUND_MS)) {
        paintTarget(true);
      }
      tick();
    },
    destroy() {
      if (state === 'destroyed') return;
      state = 'destroyed';
      clearTimeout(timer);
      events.abort();
      root.replaceChildren();
    }
  };
}
