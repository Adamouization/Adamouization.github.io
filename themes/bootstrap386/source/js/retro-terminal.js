import { createCommands, version } from './retro-terminal-commands.js';
import { createFileSystem, parseCommand, quote } from './retro-terminal-files.js';

const sessionKey = 'retro-terminal-session';
const shortcutKey = 'retro-terminal-shortcut';

function stored(area, key) {
  try {
    return window[area].getItem(key);
  } catch {
    return null;
  }
}

function store(area, key, value) {
  try {
    window[area].setItem(key, value);
  } catch {
    // The terminal can continue with its in-page state.
  }
}

function storedObject(area, key) {
  try {
    return JSON.parse(stored(area, key)) || {};
  } catch {
    return {};
  }
}

async function request(url, format, signal) {
  const response = await fetch(url, { mode: 'same-origin', signal });
  if (!response.ok) throw new Error(`Disk read error (${response.status}). Try the command again.`);
  return response[format]();
}

export function createTerminal(dialog, dedicated, installedGames = []) {
  const find = selector => dialog.querySelector(selector);
  const shell = find('.terminal-shell');
  const consolePane = find('.terminal-console');
  const output = find('.terminal-output');
  const form = find('.terminal-prompt');
  const pathLabel = find('[data-terminal-path]');
  const input = find('#terminal-command');
  const reader = find('.terminal-reader');
  const readerText = find('.terminal-reader-text');
  const readerTitle = find('#terminal-reader-title');
  const web = find('[data-terminal-web]');
  const download = find('[data-terminal-download]');
  const progress = find('[data-terminal-progress]');
  const status = find('[data-terminal-status]');
  const maximiseButton = find('[data-terminal-maximise]');
  const siteInfo = find('#terminal-site-info').content;

  const saved = storedObject('sessionStorage', sessionKey);
  const history = Array.isArray(saved.history) ? saved.history.filter(entry => typeof entry === 'string').slice(-100) : [];
  const transcript = Array.isArray(saved.transcript) ? saved.transcript.slice(-80) : [];
  const { award, count, progress: achievementProgress } = window.retroAchievements;
  const visited = new Set(Array.isArray(saved.visited) ? saved.visited : []);
  let savedPath = typeof saved.path === 'string' ? saved.path : 'C:\\';
  let resultIds = Array.isArray(saved.resultIds) ? saved.resultIds : null;
  let booted = saved.booted === true;
  let bootTimer;
  let historyIndex = history.length;
  let historyDraft = '';
  let catalogPromise, searchPromise, fsPromise, cwd;
  let activeCommand, reading, opener;
  let completionRequest = 0;

  function persist() {
    while (transcript.length > 80 || (transcript.length > 1 && JSON.stringify(transcript).length > 120000)) {
      transcript.shift();
    }
    store('sessionStorage', sessionKey, JSON.stringify({
      history, transcript, resultIds, path: savedPath, booted, visited: [...visited].slice(-50),
      maximised: !dedicated && dialog.hasAttribute('data-maximised')
    }));
  }

  dialog.addEventListener('retro:unlock', ({ detail: { name, reward } }) => {
    const message = `Achievement unlocked: ${name}${reward ? `. ${reward}` : ''}`;
    status.textContent = message;
    print(message);
  });

  function renderAchievements(block) {
    const { total, otter, terminal } = achievementProgress();
    block.textContent = [`BLOG & TERMINAL — ${total}`, `OTTER ACHIEVEMENTS — ${otter.summary}`,
      ...otter.details, '', `TERMINAL ACHIEVEMENTS — ${terminal.summary}`, ...terminal.details].join('\n');
  }

  window.addEventListener('retro:progress-changed', () => {
    output.querySelectorAll('[data-achievements]').forEach(renderAchievements);
  });

  function scrollConsole() {
    consolePane.scrollTop = consolePane.scrollHeight;
  }

  function safeURL(value) {
    try {
      const url = new URL(value, location.href);
      if (['http:', 'https:'].includes(url.protocol)) return url.href;
    } catch {
      // Ignore links with invalid URLs.
    }
  }

  function render(entry) {
    if (!entry || typeof entry !== 'object') return;
    const block = document.createElement('div');
    if (entry.achievements) {
      block.dataset.achievements = '';
      renderAchievements(block);
    } else if (typeof entry.text === 'string') {
      block.textContent = entry.text;
      if (entry.echo) block.className = 'terminal-echo';
    } else if (Array.isArray(entry.items)) {
      for (const item of entry.items) {
        if (!item || typeof item.label !== 'string') continue;
        const line = document.createElement('div');
        const href = item.url && safeURL(item.url);
        if (href) {
          const link = document.createElement('a');
          link.href = href;
          link.textContent = item.label;
          if (item.download) link.download = '';
          line.append(link);
        } else if (typeof item.command === 'string') {
          const button = document.createElement('button');
          button.type = 'button';
          button.dataset.terminalCommand = item.command;
          button.textContent = item.label;
          line.append(button);
        } else {
          line.textContent = item.label;
        }
        block.append(line);
      }
    }
    output.append(block);
    if (output.childElementCount > 80) output.firstElementChild.remove();
  }

  function append(entry) {
    if (!dialog.open || activeCommand?.signal.aborted) return;
    render(entry);
    transcript.push(entry);
    scrollConsole();
  }

  function print(text, echo = false) {
    append({ text, echo });
  }

  function data() {
    catalogPromise ??= request(dialog.dataset.catalog, 'json').catch(error => {
      catalogPromise = undefined;
      throw error;
    });
    return catalogPromise;
  }

  function fileSystem() {
    fsPromise ??= data().then(catalog => {
      const fs = createFileSystem(catalog, installedGames);
      const restored = fs.find(fs.root, savedPath);
      cwd = restored?.children ? restored : fs.root;
      savedPath = cwd.path;
      pathLabel.textContent = `${savedPath}>`;
      return fs;
    }).catch(error => {
      fsPromise = undefined;
      throw error;
    });
    return fsPromise;
  }

  function toggleMaximise(force = !dialog.hasAttribute('data-maximised')) {
    dialog.toggleAttribute('data-maximised', force);
    maximiseButton.setAttribute('aria-pressed', String(force));
    maximiseButton.setAttribute('aria-label', force ? 'Restore terminal window' : 'Maximise terminal');
  }

  function readerProgress() {
    if (!reading || !dialog.open || reader.hidden || document.hidden || !readerText.clientHeight) return;
    const distance = readerText.scrollHeight - readerText.clientHeight;
    const percent = distance <= 0 || readerText.scrollTop >= distance - 1
      ? 100 : Math.min(99, Math.floor(readerText.scrollTop / distance * 100));
    if (progress.value !== `${percent}%`) progress.value = `${percent}%`;
    if (percent === 100 && reading.post && !reading.complete) {
      reading.complete = true;
      award('reader');
      const path = new URL(reading.post.url, location.href).pathname;
      window.dispatchEvent(new CustomEvent('retro:otter', { detail: { type: 'read', path } }));
      persist();
    }
  }

  async function view(item) {
    const signal = activeCommand?.signal;
    const post = Object.hasOwn(item, 'id');
    const text = post ? await request(item.text, 'text', signal) : item.text;
    if (!dialog.open || signal?.aborted) return;
    readerTitle.textContent = `EDIT.COM — ${item.title}`;
    readerText.textContent = text || 'No text is available for this page.';
    web.href = item.url;
    download.hidden = !post;
    if (post) download.href = item.text;
    reading = { post: post ? item : null, complete: false };
    shell.hidden = true;
    reader.hidden = false;
    readerText.scrollTop = 0;
    readerText.focus({ preventScroll: true });
    if (post) window.retroReadingHistory?.visit(new URL(item.url, location.href).pathname);
    requestAnimationFrame(readerProgress);
  }

  function closeReader(focus = true) {
    if (!reading) return;
    reading = null;
    reader.hidden = true;
    shell.hidden = false;
    readerText.textContent = '';
    if (focus) input.focus({ preventScroll: true });
    scrollConsole();
  }

  function clearScreen() {
    transcript.length = 0;
    output.replaceChildren();
  }

  function boot() {
    booted = true;
    dialog.dispatchEvent(new Event('retro:terminal-boot'));
    print(`${version}\nMounting C:\\BLOG …`);
    bootTimer = setTimeout(finishBoot, 650);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) finishBoot();
  }

  function finishBoot() {
    if (!bootTimer) return;
    clearTimeout(bootTimer);
    bootTimer = undefined;
    print('Ready. Type HELP for commands or DIR to explore.');
    persist();
  }

  const commands = createCommands({
    print,
    rows: items => append({ items }),
    download(post) {
      if (!dialog.open || activeCommand?.signal.aborted) return;
      append({ items: [{ label: `Download ${post.title}`, url: post.text, download: true }] });
      output.lastElementChild.querySelector('a[download]')?.click();
    },
    data,
    search() {
      searchPromise ??= request(dialog.dataset.search, 'json').catch(error => {
        searchPromise = undefined;
        throw error;
      });
      return searchPromise;
    },
    fs: fileSystem,
    get resultIds() { return resultIds; },
    listPosts(posts) {
      if (dialog.open && !activeCommand?.signal.aborted) resultIds = posts.map(post => post.id);
    },
    get cwd() { return cwd; },
    move(node) {
      if (activeCommand?.signal.aborted) return;
      cwd = node;
      savedPath = node.path;
      pathLabel.textContent = `${savedPath}>`;
      if (node.parent) visited.add(node.path);
      if (visited.size >= 3) award('directory');
    },
    clear: clearScreen,
    restart() {
      clearScreen();
      while (cwd?.parent) cwd = cwd.parent;
      savedPath = 'C:\\';
      pathLabel.textContent = `${savedPath}>`;
      resultIds = [];
      delete input.dataset.completedValue;
      boot();
    },
    history: () => history.slice(),
    exit: () => dialog.close(),
    maximise: () => toggleMaximise(),
    home: dialog.dataset.home,
    archive: dialog.dataset.archive,
    links: [...siteInfo.querySelectorAll('[data-terminal-links] a'), ...document.querySelectorAll('[data-project-links] a')].map(link => ({
      label: link.getAttribute('aria-label') || link.textContent, url: link.getAttribute('href')
    })),
    shortcut(value) {
      const settings = document.documentElement.dataset;
      if (value) {
        settings.terminalShortcut = value;
        store('localStorage', shortcutKey, value);
      }
      return settings.terminalShortcut || stored('localStorage', shortcutKey) || 'on';
    },
    award,
    count,
    showAchievements: () => append({ achievements: true }),
    view
  });

  async function submit(value) {
    const raw = value.trim();
    if (!raw || activeCommand || reading || !dialog.open) return;
    finishBoot();
    activeCommand = new AbortController();
    completionRequest++;
    history.push(raw);
    if (history.length > 100) history.shift();
    historyIndex = history.length;
    historyDraft = '';
    input.value = '';
    input.focus({ preventScroll: true });
    print(`${savedPath}> ${raw}`, true);
    form.setAttribute('aria-busy', 'true');
    try {
      const [name, ...args] = parseCommand(raw);
      await commands.run(name?.toUpperCase() || '', args.join(' '));
    } catch (error) {
      print(error instanceof TypeError ? 'Disk read error. Check the connection and try again.' : error.message);
    } finally {
      activeCommand = undefined;
      form.removeAttribute('aria-busy');
      persist();
    }
  }

  async function complete(event) {
    const current = input.value;
    const [verb = '', partial = ''] = current.trimStart().match(/^(\S*)(?:\s+(.*))?$/)?.slice(1) || [];
    const hasArgs = !current.trimStart().startsWith('"') && /\s/.test(current.trimStart());
    const fileCommands = ['CD', 'DIR', 'TREE', 'TYPE', 'MORE', 'READ', 'OPEN', 'DOWNLOAD', 'RUN'];
    if (!current || event.shiftKey || (hasArgs && !fileCommands.includes(verb.toUpperCase()))) return;
    if (input.dataset.completedValue === current) return;
    event.preventDefault();
    const id = ++completionRequest;
    try {
      let choices;
      const commandMatches = commands.names.filter(name => name.startsWith(verb.toUpperCase()));
      if (hasArgs || !commandMatches.length) {
        const fs = await fileSystem();
        const value = (hasArgs ? partial : current.trimStart()).replace(/^"|"$/g, '');
        const split = value.search(/[\\/][^\\/]*$/);
        const base = split === -1 ? '' : value.slice(0, split + 1);
        const prefix = value.slice(base.length).toLowerCase();
        const directory = fs.find(cwd, base);
        const dirsOnly = ['CD', 'DIR', 'TREE'].includes(verb.toUpperCase());
        const entries = directory?.children ? fs.entries(directory) : [];
        if (!hasArgs && !base && directory !== fs.root) {
          entries.push(...fs.entries(fs.root).filter(entry => /\.(txt|exe)$/i.test(entry.name)));
        }
        choices = entries
          .filter(entry => entry.name.toLowerCase().startsWith(prefix) &&
            (hasArgs ? !dirsOnly || entry.children : !entry.children))
          .map(entry => `${hasArgs ? verb.toUpperCase() + ' ' : ''}${quote(base + entry.name)}`);
      } else {
        choices = commandMatches;
      }
      if (id !== completionRequest || document.activeElement !== input || input.value !== current) return;
      if (choices.length === 1) input.value = choices[0];
      else if (choices.length) status.textContent = choices.slice(0, 8).join(', ');
      else status.textContent = 'No completions.';
      if (choices.length > 1) print(choices.slice(0, 8).join('\n'));
    } catch {
      status.textContent = 'Could not load filenames for completion.';
    } finally {
      // A second Tab leaves the input even when there is no completion.
      if (id === completionRequest) input.dataset.completedValue = input.value;
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    submit(input.value);
  });
  dialog.addEventListener('click', event => {
    const button = event.target.closest('[data-terminal-command]');
    if (button) submit(button.dataset.terminalCommand);
  });
  input.addEventListener('input', () => {
    delete input.dataset.completedValue;
    completionRequest++;
    scrollConsole();
  });
  input.addEventListener('keydown', event => {
    if (event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Tab') return complete(event);
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      consolePane.scrollTop += (event.key === 'PageUp' ? -1 : 1) * consolePane.clientHeight;
    }
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    if (historyIndex === history.length) historyDraft = input.value;
    historyIndex = Math.max(0, Math.min(history.length, historyIndex + (event.key === 'ArrowUp' ? -1 : 1)));
    input.value = history[historyIndex] ?? historyDraft;
    delete input.dataset.completedValue;
    scrollConsole();
  });
  dialog.addEventListener('keydown', event => {
    if (event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
    if (bootTimer) {
      finishBoot();
      if (event.key === 'Escape') {
        event.preventDefault();
        return;
      }
    }
    if (reading && event.key === 'Escape' && !event.shiftKey) {
      // Some browsers deliver a non-cancelable dialog cancel event on repeated Escape.
      event.preventDefault();
      closeReader();
      return;
    }
    if (!reading && event.key === 'F1') {
      event.preventDefault();
      submit('HELP');
    }
  }, true);
  dialog.addEventListener('cancel', event => {
    if (!reading || !event.cancelable) return;
    event.preventDefault();
    closeReader();
  });
  dialog.addEventListener('close', () => {
    activeCommand?.abort();
    completionRequest++;
    finishBoot();
    closeReader(false);
    persist();
    if (dedicated) location.assign(dialog.dataset.home);
    else if (opener?.isConnected) opener.focus({ preventScroll: true });
  });
  find('[data-terminal-close]').addEventListener('click', () => dialog.close());
  maximiseButton.addEventListener('click', () => {
    toggleMaximise();
    persist();
  });
  find('[data-terminal-back]').addEventListener('click', () => closeReader());
  find('[data-terminal-next]').addEventListener('click', () => {
    readerText.scrollTop += readerText.clientHeight * 0.9;
    readerText.focus({ preventScroll: true });
  });
  readerText.addEventListener('scroll', readerProgress, { passive: true });
  document.addEventListener('visibilitychange', readerProgress);
  if (typeof ResizeObserver === 'function') new ResizeObserver(readerProgress).observe(readerText);

  for (const entry of transcript) render(entry);
  pathLabel.textContent = `${savedPath}>`;
  toggleMaximise(dedicated || saved.maximised === true);

  return {
    open(trigger) {
      opener = trigger;
      dialog.showModal();
      input.focus({ preventScroll: true });
      if (!booted) boot();
      award('launch');
      persist();
      scrollConsole();
    }
  };
}
