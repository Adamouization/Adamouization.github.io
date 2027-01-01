import './arcade/awards.js';

const loaders = {
  snake: () => import('./arcade/snake.js'),
  mines: () => import('./arcade/mines.js'),
  pong: () => import('./arcade/pong.js'),
  otter: () => import('./arcade/otter.js')
};
const arcade = document.querySelector('[data-arcade]');
const directory = arcade.querySelector('.retro-arcade-directory');
const game = arcade.querySelector('.retro-arcade-game');
const play = game.querySelector('[data-arcade-play]');
const status = game.querySelector('.retro-arcade-status');
const readme = arcade.querySelector('.retro-arcade-readme');
const files = Array.from(directory.querySelectorAll('[data-game]'));
const parent = directory.querySelector('[data-arcade-parent]');
const start = game.querySelector('[data-arcade-start]');
const restart = game.querySelector('[data-arcade-restart]');
const pause = game.querySelector('[data-arcade-pause]');
const helpButtons = arcade.querySelectorAll('[data-arcade-help]');
const soundToggle = document.getElementById('retro-sound-toggle');
const modalSelector = 'dialog[open], [role="dialog"][aria-modal="true"]:not([hidden]), .fancybox-wrap, #fancybox-loading';
const storageKey = 'retro-arcade-records';

let selected;
let round;
let records = {};
let storageWritable = true;

function readRecords() {
  if (!storageWritable) return records;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return saved && typeof saved === 'object' ? saved : {};
  } catch {
    return records;
  }
}

function formatScore(id, score) {
  if (!Number.isFinite(score)) return '—';
  const unit = { snake: ' fruit', mines: ' s', pong: ' pts', otter: ' m' }[id];
  return `${Math.floor(score).toLocaleString()}${unit}`;
}

function showRecords() {
  for (const file of files) {
    const id = file.dataset.game;
    file.querySelector('[data-best]').textContent = `Best: ${formatScore(id, records[id]?.best)}`;
    file.querySelector('[data-wins]').textContent = `Wins: ${records[id]?.wins || 0}`;
  }
  if (selected) {
    game.querySelector('[data-arcade-best]').textContent = `Best: ${formatScore(selected, records[selected]?.best)}`;
    game.querySelector('[data-arcade-wins]').textContent = `Wins: ${records[selected]?.wins || 0}`;
  }
}

function recordResult(id, phase, { score, won, elapsedMs }) {
  const finishedWin = phase === 'finish' && won === true;
  if (id === 'mines' && !finishedWin) return;

  records = readRecords();
  const record = { ...records[id] };
  const clearTime = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : score * 1000;
  const better = !Number.isFinite(record.best) ||
    (id === 'mines' ? clearTime < (record.elapsedMs ?? record.best * 1000) : score > record.best);
  if (better) {
    record.best = score;
    if (id === 'mines') record.elapsedMs = clearTime;
  }
  if (finishedWin) record.wins = (Number.isSafeInteger(record.wins) ? record.wins : 0) + 1;
  if (better || finishedWin) {
    records[id] = record;
    try {
      localStorage.setItem(storageKey, JSON.stringify(records));
    } catch {
      // Records still work for this visit if storage is unavailable.
      storageWritable = false;
    }
  }
  showRecords();
}

function emit(phase, id, stats) {
  window.dispatchEvent(new CustomEvent('retro:arcade', { detail: { ...stats, id, phase } }));
}

function scoreText(id, stats) {
  if (id === 'pong') return `Score: ${stats?.score ?? 0}–${stats?.opponent ?? 0}`;
  if (id === 'mines') {
    const seconds = stats?.score || (Number.isFinite(stats?.elapsedMs) ? Math.ceil(stats.elapsedMs / 1000) : undefined);
    return `Time: ${formatScore(id, seconds)}`;
  }
  return `Score: ${formatScore(id, stats?.score ?? 0)}`;
}

function showScore(id, stats) {
  const score = scoreText(id, stats);
  game.querySelector('[data-arcade-score]').textContent = score;
  return score;
}

function showState(message) {
  const state = round?.state;
  start.hidden = !!state && state !== 'error';
  pause.hidden = state !== 'running' && state !== 'paused';
  pause.textContent = state === 'paused' ? 'Resume' : 'Pause';
  restart.hidden = !round?.instance;
  play.hidden = !round?.instance;
  play.inert = state === 'paused';
  status.textContent = message;
}

function clearRound() {
  const previous = round;
  round = undefined;
  previous?.instance?.destroy();
  play.replaceChildren();
}

function syncLocation() {
  const file = files.find(link => link.hash === location.hash);
  const id = file?.dataset.game;
  if (id === selected) return;

  const previousFile = files.find(link => link.dataset.game === selected);
  clearRound();
  selected = id;
  game.hidden = !id;
  directory.hidden = !!id;
  showRecords();
  if (!id) {
    previousFile?.focus();
    return;
  }

  game.querySelector('[data-arcade-path]').textContent = `C:\\GAMES\\${id.toUpperCase()}.EXE`;
  game.querySelector('#arcade-game-title').textContent = file.querySelector('strong').textContent;
  game.querySelector('[data-arcade-summary]').textContent = file.querySelector('.retro-arcade-program span').textContent;
  showScore(id);
  showState('Ready to start.');
  if (!document.querySelector(modalSelector)) start.focus();
}

function exitGame() {
  const url = new URL(location.href);
  url.hash = '';
  history.pushState(null, '', url);
  syncLocation();
}

function focusPlay(current) {
  const target = current.focus?.isConnected
    ? current.focus : play.querySelector('[data-arcade-autofocus]') || play;
  target.focus({ preventScroll: true });
}

function pauseRound(message) {
  if (round?.state !== 'running') return;
  round.state = 'paused';
  round.instance.pause();
  showState(message);
}

function canPlay() {
  return !document.hidden && document.hasFocus() && !document.querySelector(modalSelector);
}

function mayFocusGame() {
  return game.contains(document.activeElement) || document.activeElement === document.body;
}

function handleStats(current, phase, stats) {
  if (round !== current || current.state !== 'running' || !Number.isFinite(stats?.score) || stats.score < 0) return;
  const score = showScore(current.id, stats);
  if (phase === 'finish') {
    current.state = 'finished';
    showState(`${stats.won ? 'You win!' : 'Game over.'} ${score}`);
    if (play.contains(document.activeElement)) restart.focus({ preventScroll: true });
  }
  recordResult(current.id, phase, stats);
  emit(phase, current.id, stats);
}

async function startRound() {
  if (!selected || round?.state === 'loading') return;
  clearRound();
  const current = { id: selected, state: 'loading' };
  round = current;
  showScore(current.id);
  showState('Loading executable…');
  prepareSound();

  try {
    const { default: mount } = await loaders[current.id]();
    if (round !== current) return;

    // Hold synchronous mount reports until listeners have received Start.
    const pending = [];
    const accept = (phase, stats) => {
      if (current.state === 'loading') pending.push([phase, stats]);
      else handleStats(current, phase, stats);
    };
    play.hidden = false;
    current.instance = mount(play, {
      report: stats => accept('score', stats),
      finish: stats => accept('finish', stats),
      sound: effect => {
        if (round === current && current.state === 'running') playSound(effect);
      }
    });
    current.state = 'running';
    showState('In play.');
    emit('start', current.id, { score: 0 });
    for (const [phase, stats] of pending) handleStats(current, phase, stats);
    if (!canPlay() || !mayFocusGame()) pauseRound('Paused. Choose Resume to continue.');
    else if (current.state === 'running') focusPlay(current);
  } catch {
    if (round !== current) return;
    clearRound();
    round = { id: current.id, state: 'error' };
    showState('Could not load the game. Choose Start to try again.');
    if (canPlay() && mayFocusGame()) start.focus({ preventScroll: true });
  }
}

function soundEnabled() {
  return soundToggle && !soundToggle.hidden && soundToggle.getAttribute('aria-pressed') === 'true';
}

const effects = {
  move: [220, 180, .032],
  score: [350, 780, .09],
  hit: [120, 47, .085],
  win: [260, 880, .19],
  lose: [210, 46, .16],
  jump: [240, 530, .105],
  flag: [510, 370, .065]
};
let audio;
let volume;
let lastMove = -Infinity;

function prepareSound() {
  if (!soundEnabled()) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    if (!audio) {
      audio = new Audio();
      volume = audio.createGain();
      volume.connect(audio.destination);
    }
    if (audio.state !== 'running') audio.resume().catch(() => {});
  } catch {
    // Play silently if Web Audio is unavailable.
  }
}

function playSound(effect) {
  if (!Object.hasOwn(effects, effect) || !soundEnabled() || document.hidden) return;
  if (effect === 'move' && performance.now() - lastMove < 65) return;
  prepareSound();
  if (audio?.state !== 'running' || !volume) return;
  if (effect === 'move') lastMove = performance.now();
  const [from, to, length] = effects[effect];
  const now = audio.currentTime;
  const oscillator = audio.createOscillator();
  const envelope = audio.createGain();
  oscillator.type = 'triangle';
  oscillator.frequency.setValueAtTime(from, now);
  oscillator.frequency.exponentialRampToValueAtTime(to, now + length);
  envelope.gain.setValueAtTime(0, now);
  envelope.gain.linearRampToValueAtTime(effect === 'move' ? .025 : .085, now + .006);
  envelope.gain.linearRampToValueAtTime(0, now + length);
  oscillator.connect(envelope);
  envelope.connect(volume);
  oscillator.onended = () => {
    oscillator.disconnect();
    envelope.disconnect();
  };
  oscillator.start();
  oscillator.stop(now + length);
}

function openHelp() {
  if (document.querySelector(modalSelector)) return;
  pauseRound('Paused for README.TXT. Choose Resume to continue.');
  readme.showModal();
}

function siteTakesEscape() {
  const search = document.getElementById('local-search-result');
  const menu = document.getElementById('main-nav-menu');
  return (search?.querySelector('li') && search.getClientRects().length) ||
    document.getElementById('nav-theme-menu')?.getClientRects().length ||
    document.querySelector('.retro-tooltip:not([hidden])') ||
    document.querySelector('.nav-key-help[open]')?.getClientRects().length ||
    (menu?.matches('.in, .collapsing') && document.querySelector('#main-nav .navbar-toggle')?.getClientRects().length) ||
    document.querySelector('#retro-page-loading:not([hidden])');
}

document.addEventListener('keydown', event => {
  const target = event.target;
  if (event.defaultPrevented || !event.cancelable || event.isComposing || event.keyCode === 229 ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !(target instanceof Element) ||
      target.isContentEditable || target.closest('input, textarea, select, [role="textbox"], [role="combobox"]') ||
      document.querySelector(modalSelector)) return;

  if (event.key === 'Escape' && !siteTakesEscape()) {
    // Let document-level controls dismiss first, then take priority over Escape-to-home.
    event.preventDefault();
    event.stopPropagation();
    if (event.repeat) return;
    if (selected) exitGame();
    else parent.click();
  } else if (event.key === 'F1' && !event.repeat && !siteTakesEscape() &&
      (arcade.contains(target) || target === document.body)) {
    event.preventDefault();
    openHelp();
  } else if (!selected && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
    const index = files.indexOf(target.closest('[data-game]'));
    if (index < 0 && target !== document.body) return;
    event.preventDefault();
    const next = event.key === 'ArrowDown' ? index + 1 : (index < 0 ? files.length - 1 : index - 1);
    files[(next + files.length) % files.length].focus();
  }
});

start.addEventListener('click', startRound);
restart.addEventListener('click', startRound);
game.querySelector('[data-arcade-exit]').addEventListener('click', exitGame);
pause.addEventListener('click', () => {
  if (round?.state === 'running') {
    pauseRound('Paused. Choose Resume to continue.');
  } else if (round?.state === 'paused' && canPlay()) {
    round.state = 'running';
    showState('In play.');
    prepareSound();
    round.instance.resume();
    focusPlay(round);
  }
});
for (const button of helpButtons) {
  button.hidden = false;
  button.addEventListener('click', openHelp);
}
if (soundToggle) {
  new MutationObserver(() => {
    if (volume) volume.gain.value = soundEnabled() ? 1 : 0;
    if (round?.state === 'running') prepareSound();
  }).observe(soundToggle, { attributeFilter: ['aria-pressed', 'hidden'] });
}

const pauseOnFocusLoss = () => pauseRound('Paused when focus left the game. Choose Resume to continue.');
window.addEventListener('blur', pauseOnFocusLoss);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseOnFocusLoss();
});
document.addEventListener('focusin', event => {
  if (!game.contains(event.target)) pauseOnFocusLoss();
  else if (round && play.contains(event.target)) round.focus = event.target;
});

// Some overlays do not move focus when opened. Also watch their open state.
new MutationObserver(changes => {
  if (round?.state !== 'running') return;
  const opened = changes.some(change => change.type === 'attributes'
    ? change.target.matches(modalSelector)
    : Array.from(change.addedNodes).some(node =>
      node instanceof Element && (node.matches(modalSelector) || node.querySelector(modalSelector))));
  if (opened) pauseRound('Paused while a dialog is open. Choose Resume to continue.');
}).observe(document.body, { subtree: true, childList: true, attributeFilter: ['open', 'aria-modal', 'hidden'] });

window.addEventListener('pagehide', event => {
  if (event.persisted) pauseOnFocusLoss();
  else clearRound();
});
window.addEventListener('hashchange', syncLocation);
window.addEventListener('popstate', syncLocation);
window.addEventListener('storage', event => {
  if (event.key !== storageKey && event.key !== null) return;
  records = readRecords();
  showRecords();
});

records = readRecords();
showRecords();
syncLocation();
