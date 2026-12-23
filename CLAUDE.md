# Promptuary Todos

A private to-do list at todos.promptuary.in. Colour: teal. React 19 + Vite, Tailwind v4, plain JavaScript.
Follow `../CLAUDE.md` and the `promptuary` skill at the root. `plan.md` is the history of how the app was built.

- **Names that hold people's work and can't change:** IndexedDB `todos-db` (stores `tasks`, `projects`, `tags`, `lists`, `history`, `trash`, `snapshots`); localStorage `todos-prefs`, `todos-last-version`, `todos-last-backup`, `todos-backup-reminder`, and `theme` (the first version's, only read).
- **`src/db.js` is the only file that touches the database.** Every write is wrapped in `saves()`, which tells people when it fails. A change of shape needs a new `DB_VERSION` step and a test.
- **`src/useStore.jsx`** holds every action. Read the task from the database, never from React state. To edit fields use `updateTask`: it changes only those fields, in one transaction, so another tab's edits survive, also on undo. Anything that deletes needs `pushUndo`.
- **Settings** go through `setPrefs`. A new one needs a default in `DEFAULT_PREFS`, and a check in `CHECKS` if its type alone isn't enough. The script in `index.html` sets the theme before the first paint: keep it in step with `src/themes.js` (tested).
- **Backups** say `"format": "todos-backup"`, and every one ever made must restore (`src/utils/backup.js`). A new store must be added to `exportAll`, `importAll`, `makeBackup`, `validateBackup` and `mergeBackup`.
- **Two tabs:** `src/sync.js` for tasks, the `storage` event for settings.
- **Dialogs** use `ui/Dialog.jsx`. The toast moves into the open dialog by itself. A toast with `duration: 0` comes back after a short one.
- **Tokens:** `src/styles/promptuary.css` is the brand copy with one change, `.theme-scope`, for the theme previews. Keep it when re-copying.
- **Offline:** `scripts/vite-pwa.js` writes `sw.js` from `src/sw.js` after the build.
- New actions also go in `CommandPalette.jsx`; new features in `src/help.js`, shortcuts in `src/shortcuts.js`.
- Tasks (`../tasks`) is the focus timer. Keep the Pomodoro here simple, and don't build the same feature twice.
- Release: bump `package.json` and `src/releases.js` (four notes at most).
- Before calling anything done: `npm run lint && npm test && npm run build && npm run check`, then look at `e2e/out/`.
