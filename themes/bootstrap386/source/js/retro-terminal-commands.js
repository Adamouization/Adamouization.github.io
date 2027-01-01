import { quote } from './retro-terminal-files.js';

export const version = 'Otter DOS [Version 1.0]';

export function createCommands(ctx) {
  const { print, rows } = ctx;
  const commands = new Map();
  const add = (name, usage, description, run) => commands.set(name, { usage, description, run });
  const action = (label, command) => ({ label, command });
  const requireArg = (arg, usage) => {
    if (!arg) throw new Error(`Usage: ${usage}`);
  };

  function postRows(posts, showHint = true) {
    ctx.listPosts(posts);
    if (!posts.length) return;
    rows(posts.map((post, index) => action(`[${index + 1}]  ${post.date}  ${post.title}`, `READ ${post.id}`)));
    if (showHint) print('Use READ, OPEN or DOWNLOAD with a number from this list.');
  }

  async function move(path) {
    const fs = await ctx.fs();
    const node = fs.find(ctx.cwd, path);
    if (!node?.children) throw new Error(`Directory not found: ${path}`);
    if (!path) return print(node.path);
    ctx.move(node);
    return dir('');
  }

  async function dir(path) {
    const fs = await ctx.fs();
    const node = fs.find(ctx.cwd, path);
    if (!node?.children) throw new Error(`Directory not found: ${path}`);
    print(` Volume in drive C is OTTER DOS\n Directory of ${node.path}`);
    if (node === fs.archive || node.parent === fs.archive) {
      window.dispatchEvent(new CustomEvent('retro:otter', { detail: { type: 'archive' } }));
    }
    const entries = fs.entries(node);
    const files = entries.filter(entry => !entry.post);
    if (files.length) rows(files.map(entry => {
      const ref = quote(`${node.path.replace(/\\$/, '')}\\${entry.name}`);
      if (entry.children) return action(`<DIR>  ${entry.name}${entry.label && entry.label !== entry.name ? ` — ${entry.label}` : ''}`, `CD ${ref}`);
      const verb = entry.game || /\.exe$/i.test(entry.name) ? 'RUN' : 'TYPE';
      return action(`${entry.name}${entry.label ? ` — ${entry.label}` : ''}`, `${verb} ${ref}`);
    }));
    const posts = entries.filter(entry => entry.post).map(entry => entry.post);
    postRows(posts, false);
    if (!node.children.size) print(node === fs.games ? 'No games installed yet.' : 'Directory is empty.');
    const hints = [];
    if (files.some(entry => entry.children)) hints.push('CD <folder>');
    if (files.some(entry => !entry.children && !entry.game && !/\.exe$/i.test(entry.name))) hints.push('TYPE <file>');
    if (files.some(entry => entry.game || /\.exe$/i.test(entry.name))) hints.push('RUN <program>');
    if (posts.length) hints.push('READ <n>', 'OPEN <n>', 'DOWNLOAD <n>');
    const tips = [];
    if (node !== ctx.cwd) tips.push(`CD ${quote(node.path)} to enter this folder.`);
    else if (node.parent) tips.push('CD .. to go back.');
    if (entries.length) {
      tips.push(node === ctx.cwd && files.some(entry => /\.(txt|exe)$/i.test(entry.name))
        ? 'Type a filename directly or click any item.' : 'Click any item to open it.');
    }
    print([hints.join('   '), tips.join(' ')].filter(Boolean).join('\n'));
  }

  async function file(arg, usage) {
    requireArg(arg, usage);
    const fs = await ctx.fs();
    if (/^\d+$/.test(arg) && ctx.resultIds !== null) {
      const item = fs.postFiles.get(ctx.resultIds[Number(arg) - 1]);
      if (!item) throw new Error('No such post in the last list. Try DIR or LATEST.');
      return item;
    }
    const item = fs.file(ctx.cwd, arg);
    if (!item) throw new Error(`File not found: ${arg}. Use DIR to see the available files.`);
    return item;
  }

  async function launchFile(item) {
    if (item.command) return commands.get(item.command).run('');
    if (item.game) return item.game.run(ctx);
    return ctx.view(item.post || item.page);
  }

  async function read(arg) {
    return launchFile(await file(arg, 'READ <file or number>'));
  }

  function configOptions() {
    return [
      ['CRT', document.getElementById('retro-crt-toggle')],
      ['SOUND', document.getElementById('retro-sound-toggle')]
    ];
  }

  add('HELP', 'HELP [ALL|command]', 'Show all commands or help for one', arg => {
    ctx.award('help');
    if (arg.toUpperCase() === 'ALL') {
      return print(Array.from(new Set(commands.values()), ({ usage, description }) => `${usage.padEnd(27)} ${description}`).join('\n'));
    }
    if (arg) {
      const entry = commands.get(arg.toUpperCase());
      if (!entry) throw new Error(`No help for ${arg}. Type HELP for a list.`);
      return print(`${entry.usage}\n${entry.description}.`);
    }
    print([
      'DOS TERMINAL / QUICK START',
      'DIR           List files and folders',
      'CD <path>     Browse a folder',
      'READ <n>      Read from the last list',
      'SEARCH <text> Find posts',
      'RANDOM        Read a random post',
      'COLOR         List display themes',
      '',
      'Try SEARCH movies, then READ 1.',
      'HELP ALL for every command · HELP <command> for details'
    ].join('\n'));
  });
  add('DIR', 'DIR [path]', 'List files and directories', dir);
  add('CD', 'CD [path]', 'Change directory (.. goes up; \\ returns to C:)', arg => move(arg));
  add('TREE', 'TREE [path]', 'Show the directory tree', async arg => {
    const fs = await ctx.fs();
    const node = fs.find(ctx.cwd, arg);
    if (!node?.children) throw new Error(`Directory not found: ${arg}`);
    function branch(parent, prefix) {
      const children = fs.entries(parent).filter(child => child.children);
      return children.flatMap((child, index) => {
        const last = index === children.length - 1;
        return [`${prefix}${last ? '└──' : '├──'} ${child.name}`,
          ...branch(child, `${prefix}${last ? '    ' : '│   '}`)];
      });
    }
    print([node.path, ...branch(node, '')].join('\n'));
  });
  add('TYPE', 'TYPE <file or number>', 'Read a text file', read);
  add('MORE', 'MORE <file or number>', 'Read a text file one screen at a time', read);
  add('READ', 'READ <file or number>', 'Read a post inside the terminal', read);
  add('OPEN', 'OPEN <file|n|HOME|ARCHIVE>', 'Go to the regular website page', async arg => {
    if (arg.toUpperCase() === 'HOME') return location.assign(ctx.home);
    if (arg.toUpperCase() === 'ARCHIVE') return location.assign(ctx.archive);
    const item = await file(arg, 'OPEN <file|n|HOME|ARCHIVE>');
    const url = item.post?.url || item.page?.url;
    if (!url) throw new Error('That file has no web page.');
    location.assign(url);
  });
  add('DOWNLOAD', 'DOWNLOAD <file or number>', 'Download the plain-text post', async arg => {
    const item = await file(arg, 'DOWNLOAD <file or number>');
    if (!item.post) throw new Error('Only posts have text downloads.');
    ctx.download(item.post);
  });
  add('CLEAR', 'CLEAR or CLS', 'Clear the screen without losing command history', ctx.clear);
  commands.set('CLS', commands.get('CLEAR'));
  add('RESTART', 'RESTART', 'Return to C:\\ and replay the Otter DOS startup', ctx.restart);
  add('ECHO', 'ECHO <text>', 'Print text', print);
  add('DATE', 'DATE', 'Show the current date', () => print(new Date().toLocaleDateString()));
  add('TIME', 'TIME', 'Show the current time', () => print(new Date().toLocaleTimeString()));
  add('VER', 'VER', 'Show the terminal version', () => print(version));
  add('HISTORY', 'HISTORY', 'Show previously entered commands', () => print(ctx.history().join('\n').toUpperCase()));
  add('EXIT', 'EXIT', 'Close the terminal', ctx.exit);
  add('ABOUT', 'ABOUT', 'Read about Adam', () => read('C:\\ABOUT.TXT'));
  for (const name of ['ARCHIVE', 'CATEGORIES', 'TAGS', 'GAMES']) {
    add(name, name, `Browse ${name.toLowerCase()}`, () => move(`C:\\${name}`));
  }
  add('LATEST', 'LATEST', 'Find the ten most recent posts', async () => {
    const posts = (await ctx.data()).posts.slice(0, 10);
    postRows(posts);
    if (!posts.length) print('No posts available.');
  });
  let lastRandom;
  add('RANDOM', 'RANDOM', 'Read a random post', async () => {
    const { posts } = await ctx.data();
    if (!posts.length) return print('No posts available.');
    const candidates = posts.length > 1 ? posts.filter(post => post.id !== lastRandom) : posts;
    const post = candidates[Math.floor(Math.random() * candidates.length)];
    lastRandom = post.id;
    ctx.award('random');
    return ctx.view(post);
  });
  add('SEARCH', 'SEARCH <query>', 'Search published post titles and contents', async arg => {
    requireArg(arg, 'SEARCH <query>');
    const [data, body] = await Promise.all([ctx.data(), ctx.search()]);
    const terms = arg.toLowerCase().split(/\s+/);
    const matches = data.posts.filter(post => {
      const text = [post.title, ...post.categories, ...post.tags, body[post.id]].join(' ').toLowerCase();
      return terms.every(term => text.includes(term));
    });
    print(`${matches.length} ${matches.length === 1 ? 'match' : 'matches'} for "${arg}".`);
    postRows(matches);
  });
  add('RECENT', 'RECENT [CLEAR]', 'List or clear your reading history', async arg => {
    if (arg) {
      if (arg.toUpperCase() !== 'CLEAR') throw new Error('Usage: RECENT [CLEAR]');
      if (!window.retroReadingHistory.clear()) throw new Error('History could not be cleared.');
      ctx.listPosts([]);
      return print('Reading history cleared.');
    }
    const { posts } = await ctx.data();
    const byURL = new Map(posts.map(post => [post.url, post]));
    const recent = (window.retroReadingHistory?.paths() || []).map(path => byURL.get(path)).filter(Boolean);
    postRows(recent);
    if (!recent.length) print('No posts in your reading history yet.');
  });
  add('STATS', 'STATS', 'Show blog statistics', async () => {
    const { posts, words, updated } = await ctx.data();
    const fs = await ctx.fs();
    const lastUpdated = updated ? `\nUpdated: ${new Date(updated).toLocaleDateString()}` : '';
    print(`${posts.length} posts / ${fs.categories.children.size} categories / ${fs.tags.children.size} tags\n${words.toLocaleString()} words${lastUpdated}`);
  });
  add('LINKS', 'LINKS', 'Show projects, social links and guestbook', () => rows(ctx.links));
  const feed = document.querySelector('link:is([rel="alternate"], [rel="alternative"]):is([type="application/rss+xml"], [type="application/atom+xml"])');
  if (feed) add('RSS', 'RSS', 'Subscribe to the blog feed', () => rows([{ label: 'Subscribe to the blog feed', url: feed.href }]));
  add('COLOR', 'COLOR [theme]', 'List or change website display modes', arg => {
    const display = window.retroDisplay;
    const modes = display.modes();
    if (!arg) {
      return print(modes.map(({ id, name, locked }) => {
        const state = locked ? ' [LOCKED]' : id === document.documentElement.dataset.display ? ' [ACTIVE]' : '';
        return `${id.toUpperCase().padEnd(7)} ${name}${state}`;
      }).join('\n'));
    }
    const mode = modes.find(({ id, name }) => id === arg.toLowerCase() || name.toLowerCase() === arg.toLowerCase());
    if (!mode) throw new Error('Unknown display mode. Type COLOR to list the available modes.');
    if (!display.select(mode.id)) throw new Error(`${mode.name} is locked.`);
    ctx.award('color');
    print(`Active display: ${mode.name}`);
  });
  add('SETTINGS', 'SETTINGS [option ON|OFF]', 'View or set CRT, sound and the backtick shortcut', arg => {
    const options = configOptions();
    if (!arg) {
      print(`COLOR: ${document.documentElement.dataset.display.toUpperCase()}`);
      for (const [name, button] of options) {
        const state = button.hidden ? 'UNAVAILABLE' : button.getAttribute('aria-pressed') === 'true' ? 'ON' : 'OFF';
        print(`${name}: ${state}`);
      }
      return print(`SHORTCUT: ${ctx.shortcut().toUpperCase()}\nExample: SETTINGS CRT ON`);
    }
    const [name, state, extra] = arg.toUpperCase().split(/\s+/);
    if (extra || !['ON', 'OFF'].includes(state)) throw new Error('Usage: SETTINGS <CRT|SOUND|SHORTCUT> <ON|OFF>');
    if (name === 'SHORTCUT') ctx.shortcut(state.toLowerCase());
    else {
      const button = options.find(([id]) => id === name)?.[1];
      if (!button || button.hidden) throw new Error(`${name} is unavailable.`);
      if ((button.getAttribute('aria-pressed') === 'true') !== (state === 'ON')) button.click();
    }
    print(`${name}: ${state}`);
  });
  add('ACHIEVEMENTS', 'ACHIEVEMENTS', 'Show blog and terminal achievements', ctx.showAchievements);
  add('OTTER', 'OTTER', 'Check in on the resident otter', () => print('An otter is at the keyboard. It looks like it wants a pet.'));
  add('SYSINFO', 'SYSINFO', 'Show browser, display and viewport details', () => {
    print(`${version}\nDisplay: ${document.documentElement.dataset.display}\nViewport: ${innerWidth} × ${innerHeight}\nBrowser language: ${navigator.language}\n${navigator.userAgent}`);
  });
  add('FULLSCREEN', 'FULLSCREEN', 'Toggle maximised view', ctx.maximise);
  add('RUN', 'RUN <file or program>', 'Run a virtual program', async arg => {
    requireArg(arg, 'RUN <file or program>');
    const fs = await ctx.fs();
    const item = fs.file(ctx.cwd, arg) || fs.file(fs.games, arg) || fs.file(fs.games, `${arg}.EXE`) ||
      fs.file(fs.root, arg) || fs.file(fs.root, `${arg}.EXE`);
    if (!item || (!item.command && !item.game)) throw new Error(`Program not found: ${arg}. Use GAMES to see installed games.`);
    return launchFile(item);
  });

  const secrets = new Map([
    ['PET', arg => {
      if (arg.toUpperCase() !== 'OTTER') throw new Error('Pet what? Type OTTER for a hint.');
      ctx.award('pet');
      print(" /\\_/\\\n(='.'=)\n(\")_(\")\nThe otter appreciates your kindness.");
    }],
    ['FORMAT', () => {
      ctx.award('format');
      print('ERROR: Drive protected by otters.');
    }],
    ['HACK', () => print('Access denied. The otter is watching.')],
    ['WIN', () => print('Windows is not installed. The otter prefers DOS.')],
    ['COFFEE', () => print('  ( (\n  ) )\n┌───┐)\n└───┘  Fresh from the command line.')],
    ['FORTUNE', () => {
      const fortunes = ['A directory you overlook holds a surprise.', 'A good backup is a second chance.', 'The otter believes in you.'];
      print(fortunes[Math.floor(Math.random() * fortunes.length)]);
    }],
    ['42', () => print('The answer, of course.')],
    ['SUDO', () => print('Wrong operating system.')],
    ['DOOM', () => print('It probably runs on the otter. Ask again when GAMES is stocked.')],
    ['SECRET', () => print('Some commands reward curiosity. Try PET OTTER.')],
    ['NEOFETCH', () => commands.get('SYSINFO').run('')]
  ]);

  return {
    names: [...commands.keys()],
    async run(name, arg) {
      if (commands.has(name)) {
        ctx.count(name);
        return commands.get(name).run(arg);
      }
      if (secrets.has(name)) {
        ctx.count(name);
        return secrets.get(name)(arg);
      }
      if (name.endsWith('.EXE')) {
        ctx.count(name);
        return commands.get('RUN').run(name);
      }
      if (name && !arg) {
        const fs = await ctx.fs();
        const item = fs.file(ctx.cwd, name);
        if (item && !item.children && !/^\d+$/.test(name)) {
          ctx.count('TYPE');
          return launchFile(item);
        }
      }
      throw new Error(`Bad command or file name: ${name}. Type HELP for a list.`);
    }
  };
}
