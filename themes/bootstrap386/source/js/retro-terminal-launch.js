(() => {
  const dialog = document.getElementById('retro-terminal');
  if (typeof dialog?.showModal !== 'function') return;

  const route = document.querySelector('[data-terminal-route]');
  const start = route?.querySelector('[data-terminal-start]');
  const engineURL = new URL('retro-terminal.js', document.currentScript.src);
  let engine;
  let starting = false;

  async function createTerminal() {
    const module = await import(engineURL);
    const games = JSON.parse(dialog.dataset.arcadePrograms).map(([id, title]) => ({
      filename: `${id.toUpperCase()}.EXE`,
      title,
      run(ctx) {
        location.assign(new URL(`game/#${id}`, new URL(ctx.home, location.origin)));
      }
    }));
    return module.createTerminal(dialog, Boolean(route), games);
  }

  async function launch(trigger) {
    if (starting || dialog.open) return;
    starting = true;
    try {
      engine ??= createTerminal();
      const terminal = await engine;
      if (!document.querySelector('dialog[open], .fancybox-wrap, [aria-modal="true"]:not([hidden])')) {
        terminal.open(trigger);
      }
    } catch {
      engine = undefined;
      if (start) start.textContent = 'Retry loading terminal';
      else if (trigger?.matches('[data-terminal-launch]')) location.assign(trigger.href);
      else location.assign(new URL('terminal/', new URL(dialog.dataset.home, location.origin)));
    } finally {
      starting = false;
    }
  }

  for (const link of document.querySelectorAll('[data-terminal-launch]')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-controls', dialog.id);
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      launch(link);
    });
  }

  window.addEventListener('keydown', event => {
    if (event.key !== '`' || event.defaultPrevented || event.repeat || event.isComposing ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.target.isContentEditable ||
        event.target.closest?.('input, textarea, select, [role="textbox"], [role="combobox"]') ||
        document.querySelector('dialog[open], .fancybox-wrap, [aria-modal="true"]:not([hidden])') ||
        document.documentElement.dataset.terminalShortcut === 'off') return;
    try {
      if (localStorage.getItem('retro-terminal-shortcut') === 'off' &&
          document.documentElement.dataset.terminalShortcut !== 'on') return;
    } catch {
      // The current page can still use the shortcut without storage.
    }
    event.preventDefault();
    launch(document.activeElement);
  });

  if (start) {
    start.hidden = false;
    start.addEventListener('click', () => launch(start));
    launch(start);
  }
})();
