(function () {
  'use strict';

  const key = 'retro-reading-history';
  const limit = 5;
  const widget = document.getElementById('sidebar-reading-history');
  const currentPost = document.currentScript.dataset.readingHistoryPath;

  if (!widget && !currentPost) return;

  function isLocalPath(path) {
    return typeof path === 'string' && /^\/(?!\/)[^\s\\?#]*$/.test(path)
      && new URL(path, window.location.origin).pathname === path;
  }

  function readPaths() {
    try {
      const paths = JSON.parse(localStorage.getItem(key));
      return Array.isArray(paths) ? [...new Set(paths.filter(isLocalPath))] : [];
    } catch {
      return [];
    }
  }

  function recordVisit() {
    if (!isLocalPath(currentPost)) return;
    const paths = [currentPost, ...readPaths().filter(path => path !== currentPost)].slice(0, limit);
    try {
      localStorage.setItem(key, JSON.stringify(paths));
    } catch {
      // A blocked or full storage area must not interfere with reading.
    }
  }

  recordVisit();
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    recordVisit();
    if (widget) renderHistory();
  });

  if (!widget) return;

  const list = widget.querySelector('ol');
  const message = document.getElementById('reading-history-message');
  let postIndex;

  async function renderHistory() {
    if (readPaths().length === 0) {
      list.replaceChildren();
      widget.hidden = true;
      return;
    }

    // Request the same public catalog for every reader; never send their stored paths.
    postIndex ??= fetch(widget.dataset.postIndex, { mode: 'same-origin', cache: 'no-cache' })
      .then(response => response.ok ? response.json() : [])
      .then(entries => new Map(entries))
      .catch(() => new Map());

    const posts = await postIndex;
    const items = readPaths().filter(path => typeof posts.get(path) === 'string')
      .slice(0, limit)
      .map(path => {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = path;
        link.textContent = posts.get(path);
        item.append(link);
        return item;
      });

    list.replaceChildren(...items);
    widget.hidden = items.length === 0;
  }

  widget.querySelector('button').addEventListener('click', () => {
    try {
      localStorage.removeItem(key);
    } catch {
      message.textContent = 'History could not be cleared.';
      message.focus();
      return;
    }

    renderHistory();
    message.textContent = 'Reading history cleared.';
    message.focus();
  });

  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) renderHistory();
  });
  renderHistory();
})();
