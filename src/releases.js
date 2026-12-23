// ── Release notes, newest first (Settings → Versions). Four notes at most ─────────
export const RELEASES = [
  {
    version: '0.4.1',
    date: '2026-12-23',
    title: 'A picture for shared links',
    notes: ['A link to Todos now shows a picture when you share it.'],
  },
  {
    version: '0.4.0',
    date: '2026-12-23',
    title: 'Undo and timers you can trust',
    notes: [
      'Pressing Undo right after a change always undoes that change, even while it’s still being saved.',
      'Task timers count from the moment you press Start.',
      'Quick add no longer takes the keyboard back after you’ve clicked somewhere else.',
    ],
  },
  {
    version: '0.3.0',
    date: '2026-12-23',
    title: 'Safer data, and the same Settings as every app',
    notes: [
      'Restoring a backup shows what’s inside first, and can add it to what you have instead of replacing it.',
      'Settings follow in every open tab, undo leaves changes from another tab alone, and you’re told if something can’t be saved.',
      'Settings has App, Versions and About sections, the date of your last backup, and Delete everything.',
      'Todos has its own logo. In the header, Settings and Help are now last, and the theme button switches light and dark.',
    ],
  },
  {
    version: '0.2.0',
    date: '2026-12-22',
    title: 'The Promptuary look',
    notes: [
      'Todos now shares its logo, colours and type with the other Promptuary apps. Its colour is teal.',
      'Task lists are one clean card, and the patterned background is gone.',
      'Light and Dark are redrawn. High contrast and the other themes still work, and your choice is kept.',
      'Your tasks, projects and settings are unchanged.',
    ],
  },
  { version: '0.1.0', date: '2026-12-22', title: 'First release', notes: ['Todos is live at todos.promptuary.in.'] },
]
