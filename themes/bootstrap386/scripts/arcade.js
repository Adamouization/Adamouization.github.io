const games = [
  {
    id: 'snake',
    title: 'Orchard Coil',
    unit: 'fruit',
    summary: 'Collect fruit. Leave room to turn.',
    instructions: 'Steer with the arrows or WASD, tap the D-pad, or swipe the board. Collect fruit to grow. Avoid the walls and your own tail; fill the board to win.',
    icon: 'M2 11h3V7h3v4h5V5h-2V3h5v10H6v3H2z M9 1h2v2H9z'
  },
  {
    id: 'mines',
    title: 'Seismic Survey',
    record: 'time',
    unit: 's',
    summary: 'Clear a 9 × 9 field of hidden mines.',
    instructions: 'Click or tap to reveal a cell. Right-click or use Flag mode to mark mines. On the board, use arrows to move, Enter or Space to act, and F to flag. Reveal every safe cell to win.',
    icon: 'M7 1h2v4h3V3h2v2h-2v2h5v2h-5v3h2v2h-2v-2H9v5H7v-5H4v2H2v-2h2V9H0V7h4V4H2V2h2v2h3z'
  },
  {
    id: 'pong',
    title: 'Relay Rally',
    summary: 'First to seven against the computer.',
    instructions: 'Use W/S or ↑/↓ on the court, or tap and drag to move your paddle. Your first move serves each point. Score seven before the computer does.',
    icon: 'M1 3h3v10H1zm12 2h3v10h-3zM7 7h3v3H7z'
  },
  {
    id: 'otter',
    title: 'Otter Run',
    unit: 'm',
    summary: 'Ride across London. Look out for hazards.',
    instructions: 'Press Space or ↑, or tap the course to jump. Clear obstacles and catch fish for 10 bonus metres. Ride as far as you can.',
    icon: 'M4 1h4v2h4v3H9v4h3v2h4v4h-3v-3H9v3H6v-3H2V9h3V6H4z'
  },
  {
    id: 'sudoku',
    title: 'Sudoku',
    record: 'time',
    unit: 's',
    summary: 'Fill a 9 × 9 grid without repeating a digit.',
    instructions: 'Place 1–9 once in each row, column and 3 × 3 box. Select a cell with the arrows or by tapping, then type a digit or use the keypad. Use Backspace or Delete to erase, N for pencil notes, and U or Ctrl/⌘+Z to undo. The keypad also has Pencil, Erase and Undo. Time starts with your first edit and excludes pauses.',
    icon: 'M1 1h15v15H1zM2 2v4h4V2zM7 2v4h4V2zM12 2v4h3V2zM2 7v4h4V7zM7 7v4h4V7zM12 7v4h3V7zM2 12v3h4v-3zM7 12v3h4v-3zM12 12v3h3v-3zM3 3h2v2H3zM8 8h2v2H8zM13 13h1v1h-1z'
  },
  {
    id: 'bricks',
    title: 'Kiln Shift',
    summary: 'Break bricks across three chambers.',
    instructions: 'Steer with ←/→ or A/D, or drag on the playfield. Press Space or tap Launch to release the core. Clear three chambers with three lives. Each brick earns 100 points and each chamber earns 500; riveted bricks take two hits.',
    icon: 'M1 2h7v3H1zm8 0h7v3H9zM4 6h9v3H4zm3 5h3v3H7zm-4 4h11v2H3z'
  },
  {
    id: 'blocks',
    title: 'Rivet Works',
    summary: 'Fit falling parts to clear 18 rows.',
    instructions: 'Focus the well: ←/→ moves, ↓ lowers, ↑ or X turns clockwise, Z turns counterclockwise, and Space drops. The six touch buttons do the same. A blocked spawn ends the run. Placements, hard drops and line clears earn points.',
    icon: 'M2 2h6v3H5v6H2zm7 4h6v6H9zM2 12h6v3H2zm7 1h6v2H9z'
  },
  {
    id: 'invaders',
    title: 'Beacon Breakers',
    summary: 'Defend the relay through three waves.',
    instructions: 'Steer with ←/→ or A/D and hold Space to fire. On touch, drag the field or hold a direction button; hold Pulse to fire. Each wave waits for a fresh fire press. Score for hits that destroy ships and for clearing formations.',
    icon: 'M3 2h3v2h5V2h3v3h2v5h-3V8H4v2H1V5h2zm2 3v2h2V5zm5 0v2h2V5zM7 13h3v2h3v2H4v-2h3z'
  },
  {
    id: '2048',
    title: 'Register 2048',
    summary: 'Merge matching tiles to build 2048.',
    instructions: 'Use arrows or WASD, swipe the board, or tap the direction buttons. Equal tiles merge once per shift. Each merge earns the value of the new tile. Make 2048 before the board locks.',
    icon: 'M1 1h7v7H1zm8 0h7v7H9zM1 9h7v7H1zm8 0h7v7H9zM3 3v3h3V3zm8 8v3h3v-3z'
  },
  {
    id: 'sol',
    title: 'Klondike Solitaire',
    record: 'low',
    unit: 'moves',
    summary: 'Build four foundations from ace to king.',
    instructions: 'Tap a card or stack, then its destination. Select the stock to draw one card or recycle. On the board, use arrows and Enter/Space; U undoes and C clears selection. Each draw, recycle or transfer counts as one move; undo rewinds the count. Restart deals new cards.',
    icon: 'M1 5h3v10h9v2H1zM5 1h11v13H5zm3 4v2H7v2h1v2h2V9h2V7h-2V5z'
  },
  {
    id: 'chess',
    title: 'Chess Terminal',
    record: 'low',
    unit: 'moves',
    summary: 'Play White against the local computer.',
    instructions: 'Tap your piece and its destination, or use arrows and Enter/Space on the board. C clears selection. Choose a piece from the promotion buttons when prompted. Checkmate the computer; only White’s moves count.',
    icon: 'M3 1h3v3h2V1h2v3h2V1h3v6h-3v6l3 2v2H3v-2l3-2V7H3z'
  },
  {
    id: 'adventure',
    title: 'Last Light at Reedbank',
    record: 'low',
    unit: 'moves',
    summary: 'Restore a beacon and guide the last ferry home.',
    instructions: 'Type commands and press Enter, or tap the choices. Use ↑/↓ to recall typed commands at the prompt. HELP, HINT, LOOK and INVENTORY are free. Each counted command is one move.',
    icon: 'M1 1h15v12H9l-4 4v-4H1zm2 2v8h11V3zm1 1 4 3-4 3V8l1-1-1-1zm5 4h4v2H9z'
  },
  {
    id: 'maze',
    title: 'Switchback Survey',
    record: 'low',
    unit: 'moves',
    summary: 'Find the keys and hatches in three sectors.',
    instructions: 'Focus the map and use arrows or WASD, or tap the D-pad. Collect each sector’s keys before entering its hatch. Each successful tile step counts as one move. Restart generates new maps.',
    icon: 'M1 1h15v15h-5v-2h3V8H9v3H5V5h7v2H7v2h1V6h6V3H3v11h6v2H1z'
  },
  {
    id: 'type',
    title: 'Prompt Relay',
    record: 'finish',
    unit: 'WPM',
    summary: 'Copy command cards in a 60-second round.',
    instructions: 'Focus the console and copy each line, then press Enter. Letter case does not matter; Backspace rewinds one matched character. Use the on-screen keyboard on touch. Net WPM is matched characters minus mistakes, divided by five and rounded down (minimum zero). Finish at 20 WPM or higher to win.',
    icon: 'M1 4h15v9H1zm2 2v2h2V6zm4 0v2h2V6zm4 0v2h3V6zm-7 4v1h9v-1z'
  },
  {
    id: 'memory',
    title: 'Signal Vault',
    record: 'low',
    unit: 'moves',
    summary: 'Match eight pairs of pixel symbols.',
    instructions: 'Tap tiles or use arrows and Enter/Space with board focus. Each attempt to match two distinct tiles counts as a move. Match all eight pairs to win.',
    icon: 'M1 2h6v12H1zm8 0h7v12H9zM3 6v4h2V6zm8-1v2H9v2h2v2h2V9h2V7h-2V5z'
  },
  {
    id: 'fish',
    title: 'Reedline Angler',
    summary: 'Catch fish and avoid rubbish for 60 seconds.',
    instructions: 'Steer with ←/→ or A/D; press Space to cast. On touch, drag the river or use the direction buttons, then tap Cast. Perch earn 100, golden carp earn 300, and rubbish costs a life. Finish with 600 points and at least one life to win.',
    icon: 'M1 7h3l3-3h6l3 4-3 4H7L4 9H1l1-1zm10-1v2h2V6z'
  },
  {
    id: 'bonk',
    title: 'Reedbank Bonk',
    summary: 'Catch quick pop-up targets in a 30-second round.',
    instructions: 'Press Start round. Tap an otter or press its number 1–9 with the board focused. You can also use arrows and Enter/Space. Brown otters earn 10 and the rare golden otter earns 40. Finish with 180 points or more to win.',
    icon: 'M1 11h15v5H1zm3-8h2v2h5V3h2v3h2v4H2V6h2zm1 4v2h2V7zm5 0v2h2V7z'
  }
];

const groups = [
  { id: 'originals', title: 'Originals', files: ['snake', 'mines', 'pong', 'otter'] },
  { id: 'arcade', title: 'Arcade', files: ['bricks', 'blocks', 'invaders', 'fish', 'bonk'] },
  { id: 'puzzles', title: 'Puzzles', files: ['sudoku', '2048', 'memory', 'maze'] },
  { id: 'tabletop', title: 'Tabletop', files: ['sol', 'chess'] },
  { id: 'console', title: 'Console', files: ['adventure', 'type'] }
].map(({ files, ...group }) => ({
  ...group,
  games: files.map(id => games.find(game => game.id === id))
}));

hexo.extend.helper.register('arcade_programs', () =>
  JSON.stringify(games.map(({ id, title }) => [id, title]))
);

hexo.extend.helper.register('arcade_record_policies', () =>
  JSON.stringify(games.map(({ id, record = 'high' }) => [id, record]))
);

hexo.extend.generator.register('arcade', () => ({
  path: 'game/index.html',
  layout: 'arcade',
  data: { layout: 'arcade', arcade: true, title: 'DOS Arcade', games, groups }
}));
