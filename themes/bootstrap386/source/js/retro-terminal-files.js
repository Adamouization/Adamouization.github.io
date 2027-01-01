const fold = value => value.trim().toLowerCase();

export function quote(value) {
  return /\s/.test(value) ? `"${value}"` : value;
}

export function parseCommand(value) {
  const tokens = value.match(/"[^"]*"|[^\s"]+/g) || [];
  if ((value.match(/"/g) || []).length % 2) throw new Error('Close the quoted name with ".');
  return tokens.map(token => token.replace(/^"|"$/g, ''));
}

function deskName(label) {
  return label.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').trim() || 'UNNAMED';
}

export function createFileSystem({ posts, pages }, installedGames) {
  const root = { name: 'C:', path: 'C:\\', children: new Map() };
  const postFiles = new Map();

  function add(parent, name, properties) {
    const node = { name, parent, ...properties };
    parent.children.set(fold(name), node);
    return node;
  }

  function directory(parent, name, label) {
    let candidate = name;
    for (let copy = 2; parent.children.has(fold(candidate)); copy++) candidate = `${name} (${copy})`;
    return add(parent, candidate, {
      label, path: `${parent.path.replace(/\\$/, '')}\\${candidate}`, children: new Map()
    });
  }

  const archive = directory(root, 'ARCHIVE', 'Browse posts by year');
  const categories = directory(root, 'CATEGORIES', 'Browse posts by category');
  const tags = directory(root, 'TAGS', 'Browse posts by tag');
  const games = directory(root, 'GAMES', 'Installed games');
  const system = directory(root, 'SYSTEM', 'Preferences and progress');
  const sitePages = directory(root, 'PAGES', 'Website pages');
  const years = new Map();
  const categoryDirs = new Map();
  const tagDirs = new Map();

  function addPost(parent, post) {
    return add(parent, `${post.id}.txt`, { label: post.title, post });
  }

  function groupPost(parent, directories, label, post) {
    if (!directories.has(label)) directories.set(label, directory(parent, deskName(label), label));
    addPost(directories.get(label), post);
  }

  for (const post of posts) {
    const year = post.date.slice(0, 4);
    if (!years.has(year)) years.set(year, directory(archive, year));
    postFiles.set(post.id, addPost(years.get(year), post));
    for (const label of post.categories) groupPost(categories, categoryDirs, label, post);
    for (const label of post.tags) groupPost(tags, tagDirs, label, post);
  }

  for (const page of pages) {
    if (page.path === 'categories' || page.path === 'tags') {
      add(sitePages, page.path.toUpperCase(), { page, command: page.path.toUpperCase(), label: `Browse ${page.path}` });
      continue;
    }
    const stem = deskName(page.path.toUpperCase());
    let name = `${stem}.TXT`;
    for (let copy = 2; sitePages.children.has(fold(name)); copy++) name = `${stem} (${copy}).TXT`;
    add(sitePages, name, { label: page.title, page });
    if (['about', 'privacy'].includes(page.path)) add(root, name, { label: page.title, page });
  }

  add(root, 'README.TXT', { command: 'HELP', label: 'Getting started' });
  add(root, 'LINKS.TXT', { command: 'LINKS', label: 'Other places on the web' });
  add(root, 'RANDOM.EXE', { command: 'RANDOM', label: 'Read a random post' });
  add(root, 'STATS.EXE', { command: 'STATS', label: 'Website statistics' });
  add(root, 'ACHIEVEMENTS.EXE', { command: 'ACHIEVEMENTS', label: 'Blog and terminal achievements' });
  add(system, 'DISPLAY.CFG', { command: 'COLOR', label: 'Display modes' });
  add(system, 'SETTINGS.CFG', { command: 'SETTINGS', label: 'Website preferences' });
  add(system, 'HISTORY.TXT', { command: 'RECENT', label: 'Reading history' });
  add(system, 'ACHIEVEMENTS.DAT', { command: 'ACHIEVEMENTS', label: 'Achievement progress' });
  for (const game of installedGames) {
    add(games, game.filename, { game, label: game.title });
  }

  function entries(node) {
    return Array.from(node.children.values());
  }

  function find(start, path) {
    if (typeof path !== 'string' || !path.trim()) return start;
    const absolute = /^(?:c:|[\\/])/i.test(path);
    const names = path.replace(/^c:/i, '').split(/[\\/]+/).filter(Boolean);
    let node = absolute ? root : start;
    for (const name of names) {
      if (name === '.') continue;
      if (name === '..') {
        node = node.parent || root;
        continue;
      }
      if (!node.children) return;
      const byNumber = /^\d+$/.test(name) && entries(node).filter(entry => entry.post)[Number(name) - 1];
      node = node.children.get(fold(name)) || byNumber;
      if (!node) return;
    }
    return node;
  }

  function file(start, name) {
    const names = /\.txt$/i.test(name) ? [name] : [name, `${name}.TXT`];
    for (const candidate of names) {
      const local = find(start, candidate);
      if (local && !local.children) return local;
      if (!/[\\/]/.test(candidate) && /\.txt$/i.test(candidate)) {
        const fallback = root.children.get(fold(candidate));
        if (fallback) return fallback;
      }
    }
    const search = fold(name).replace(/\.txt$/, '');
    const exact = postFiles.get(search);
    if (exact) return exact;
    const matches = [...postFiles.values()].filter(node => fold(node.label) === search);
    if (matches.length === 1) return matches[0];
  }

  return { root, archive, categories, tags, games, entries, find, file, postFiles };
}
