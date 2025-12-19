# Project selection behavior

- The sidebar shows the currently selected project under the `VibeMovieing` label. When no project is selected, only the `Project` tab is visible; the `Story`, `Characters`, and `Scenes` tabs stay hidden until a project is chosen.
- The `Project` tab lets you pick an existing project or create a new one. Selecting a project updates the sidebar label and unlocks the other tabs.
- Other tabs currently render placeholder copy that is scoped to the selected project; add their real content with the same assumption that a project is always selected first.
- The UI now calls a local API (`/api/projects`) provided by the Vite dev/preview servers. That API reads/writes the SQLite database through `src/lib/db.js`.

# SQLite setup

- Migrations live in `db/migrations.sql`. They create a migrations ledger plus tables:
  - `projects` (`id`, `name`, `story`, `scenario`, `characters`, `scenes`, `created_at`) with three seeded rows.
  - `projectsettings` (`project`, `setting`, `value`, `created_at`).
  This file is for manual rebuilds only.
- The working database is `db/projects.db`. Recreate it with:
  - `sqlite3 db/projects.db < db/migrations.sql`
- A Node-side helper is available at `src/lib/db.js` (better-sqlite3). It keeps migrations in code, runs them on load, and exposes helpers to list/create projects. This is what the API uses at runtime.
- The React UI ships with the same sample project names in-memory; wire up the helper above (or another API) if you want the UI to read/write the SQLite database.

# API

- The Vite dev/preview servers expose:
  - `GET /api/projects` — list projects with their stories.
  - `POST /api/projects` — create a project by name.
  - `POST /api/story` — save a story for a project (`name`, `story`).
  - `GET /api/settings?project={name}` — fetch settings for a project (includes defaults).
  - `POST /api/settings` — save settings for a project (`project`, `settings` object).
  - `POST /api/scenario` — generate a scenario for a project using the stored story + settings; pass `scenario` in the body to save it instead of generating.
  - `POST /api/characters` — generate a character list for a project using the stored story + settings; pass `characters` in the body to save it instead of generating.
  - `POST /api/scenes` — generate a scenes/locations list for a project using the stored story + settings; pass `scenes` in the body to save it instead of generating.

# AI generation

- The scenario generator lives at `src/utils/generate-scenario.js` and is invoked server-side by `POST /api/scenario`.
- It uses the OpenAI Responses API via the `openai` npm package.
- Configure your key in `.env` as `OPENAI_API_KEY` (prioritized over process env). Optional: `OPENAI_MODEL` (defaults to `gpt-5.2`; when that model is used, reasoning is set to `high`).
