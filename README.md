# TaskNova

An AI-powered, local-first task manager. Capture tasks in plain language, let **Nova** (the built-in
assistant, powered by Google Gemini) plan your day and break big tasks into steps, and track your
progress with a focus timer and insights.

Your tasks live in your browser. No account, no database. The app works fully offline; only the AI
features need a network connection and an API key.

## Features

| Area                | What you get                                                                                                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Quick add**       | `Call Sam tomorrow 4pm #personal !high ~30m every week` becomes a task with a date, time, tag, priority, estimate and repeat rule, previewed live as you type. Works offline. |
| **AI quick add**    | <kbd>Ctrl/⌘</kbd>+<kbd>Enter</kbd> lets Nova split a sentence into several well-formed tasks.                                                                                 |
| **Plan my day**     | Nova picks and orders today's work to fit the time you have, with a short rationale and tips.                                                                                 |
| **AI breakdown**    | One click turns a vague task into concrete subtasks with a time estimate.                                                                                                     |
| **Ask Nova**        | Chat with an assistant that can see your open tasks. Answers render as safe Markdown.                                                                                         |
| **Views**           | Today (overdue, daily goal, streak), Inbox, Upcoming (7-day agenda), Projects, Tags, Completed.                                                                               |
| **Board**           | Kanban columns with drag and drop (mouse, touch and keyboard).                                                                                                                |
| **Recurring tasks** | Daily, weekdays, weekly, monthly, yearly. Completing one schedules the next.                                                                                                  |
| **Focus**           | Pomodoro timer that keeps running across pages and background tabs, with a chime, notifications and per-task focus time.                                                      |
| **Insights**        | Completions and focus time per day, streaks and project progress.                                                                                                             |
| **Keyboard first**  | Command palette (<kbd>Ctrl/⌘</kbd>+<kbd>K</kbd>), <kbd>N</kbd> to add, <kbd>G</kbd> then a letter to jump, <kbd>?</kbd> for all shortcuts.                                    |
| **Everything else** | Undo for every destructive action, dark mode, mobile layout, offline support (PWA), backup export/import, multi-tab sync.                                                     |

## Quick start

Requires Node.js 20 or newer.

```bash
npm install
cp .env.example .env     # then paste your Gemini key into .env (optional)
npm run dev              # http://localhost:5173
```

Get a free Gemini API key at <https://aistudio.google.com/apikey>. Without a key the app runs
normally and the AI buttons are hidden or explain how to turn AI on.

## Scripts

| Command           | Purpose                                                                |
| ----------------- | ---------------------------------------------------------------------- |
| `npm run dev`     | Dev server with hot reload; also serves `/api/ai` locally.             |
| `npm run build`   | Type-check and build to `dist/`.                                       |
| `npm run preview` | Serve the production build.                                            |
| `npm test`        | Run the test suite (Vitest + Testing Library).                         |
| `npm run check`   | Type-check, lint and test: what CI runs (plus format check and build). |
| `npm run format`  | Format with Prettier.                                                  |

## Deploy to Vercel

1. Import the repository in Vercel. The framework (Vite) and settings come from `vercel.json`.
2. Add `GEMINI_API_KEY` under **Settings → Environment Variables**. Optionally set `GEMINI_MODEL`
   (default `gemini-2.5-flash`).
3. Deploy. `api/ai.ts` becomes a serverless function; everything else is static.

Any host that serves static files and can run the `api/ai.ts` handler (a standard
`Request → Response` function) works the same way.

## Architecture

```
api/ai.ts              Vercel function: thin adapter over server/ai/http.ts
server/ai/             AI backend: validation, prompts, Gemini client, rate limiting
shared/                Code used by both sides: domain constants and the AI API contract (zod)
src/
  app/                 Router, app shell, sidebar, error boundary
  pages/               One component per route (heavy pages are lazily loaded)
  features/
    tasks/             Task model, selectors, quick-add parser, recurrence, task UI
    ai/                Day plan, chat, task context sent to the model
    focus/             Pomodoro timer store and ticker
    command/           Command palette and shortcuts
    insights/          Charts
    projects/          Project dialog
  stores/              Zustand stores: persisted data (task-store) and ephemeral UI state
  components/          Shared UI primitives (Button, Dialog, Field, Markdown, ...)
  lib/                 Framework-free helpers: dates, formatting, AI client
```

Design decisions:

- **Local-first.** All data is in `localStorage`, versioned with migrations (`STORAGE_VERSION` in
  `src/stores/task-store.ts`), validated with zod on import, and synced between open tabs.
- **The API key never reaches the browser.** The client calls `/api/ai`; the server holds the key,
  validates every request and every model answer against `shared/ai-contract.ts`, rate-limits per
  client, and refuses plan answers that reference tasks it was not given.
- **One contract, two ends.** Request and response schemas are shared by client and server, so a
  breaking change fails at compile time, and malformed responses fail loudly instead of rendering.
- **Minimal data to the model.** Plan and chat requests send open tasks' titles, dates, priorities,
  tags and estimates, never notes. Breakdown sends the one task's title and notes.
- **Prompt-injection hygiene.** User text is passed to the model as JSON data, separate from the
  instructions, and model output is rendered as text (the Markdown renderer never injects HTML).
- **Dates are calendar dates.** Due dates are stored as `yyyy-MM-dd` in the user's local time, so a
  task due Friday stays on Friday across time zones.
- **Accurate timers.** The focus timer stores an absolute end time, so background-tab throttling
  and navigation never make it drift.
- **Accessible by default.** Native `<dialog>` for focus trapping, labelled controls, keyboard
  alternatives for drag and drop, visible focus, reduced-motion support and screen-reader tables
  behind every chart.

## Privacy

Tasks never leave your device unless you use an AI feature. When you do, only the fields described
above are sent to your server and from there to Google's Gemini API under your API key.

## Testing

`npm test` runs unit tests for the parser, recurrence, selectors, store (including migrations and
backup round-trips), the AI handler (with the model stubbed out) and the Markdown renderer, plus
integration tests that render the real router: adding, completing and undoing tasks, the command
palette, keyboard navigation and the AI-off state.
