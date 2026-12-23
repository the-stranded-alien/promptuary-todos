# Promptuary Todos

A to-do list with projects, reminders, a board and a day planner: [todos.promptuary.in](https://todos.promptuary.in).
Part of [Promptuary](https://promptuary.in). Tasks are saved in your browser; nothing is uploaded.

```bash
npm install
npm run dev                      # http://localhost:5173
npm run lint && npm test
npm run build && npm run check   # dist/, then every check in real Chrome, side by side
```

- React 19 and Vite, Tailwind v4 with the Promptuary tokens (`src/styles/`), IconPark icons through `src/icons.jsx`.
- Data is in IndexedDB (`src/db.js`), settings in localStorage (`src/prefs.js`). `CLAUDE.md` lists the names that must not change.
- `npm run build` also writes the service worker, so Todos works offline.
- Every release needs a version bump in `package.json` and an entry in `src/releases.js`.
- Pushing to `main` runs every check, then deploys to GitHub Pages. Domain: `public/CNAME`.
