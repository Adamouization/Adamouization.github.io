const games = [
  {
    id: 'snake',
    title: 'Orchard Coil',
    summary: 'Collect fruit. Leave room to turn.',
    instructions: 'Steer with the arrows or WASD, tap the D-pad, or swipe the board. Collect fruit to grow. Avoid the walls and your own tail; fill the board to win.',
    icon: 'M2 11h3V7h3v4h5V5h-2V3h5v10H6v3H2z M9 1h2v2H9z'
  },
  {
    id: 'mines',
    title: 'Seismic Survey',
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
    summary: 'Ride across London. Look out for hazards.',
    instructions: 'Press Space or ↑, or tap the course to jump. Clear obstacles and catch fish for 10 bonus metres. Ride as far as you can.',
    icon: 'M4 1h4v2h4v3H9v4h3v2h4v4h-3v-3H9v3H6v-3H2V9h3V6H4z'
  }
];

hexo.extend.generator.register('arcade', () => ({
  path: 'game/index.html',
  layout: 'arcade',
  data: { layout: 'arcade', arcade: true, title: 'DOS Arcade', games }
}));
