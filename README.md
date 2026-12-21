# SkillPath AI

SkillPath AI is a React and Node.js learning coach based on the
`SkillPath AI — Master Competition & Action Guide`. It creates an adaptive
practice roadmap from a learner's skill, level, goal, available time, and budget.

## How the app works

1. **Create a profile:** choose Guitar, Soccer, Drawing, or Coding, then enter a
   level, goal, daily practice time, and budget.
2. **Generate a roadmap:** the React app sends the profile to `/api/roadmap`.
   The Node.js server either asks OpenAI for a JSON task list or uses its local
   fallback list when no API key is configured.
3. **Practice:** roadmap tasks are shown as interactive cards. Users can check
   off tasks and see overall completion progress.
4. **Reflect and adapt:** users enter what felt easy or difficult. The app sends
   this reflection to `/api/adapt`, where the server requests updated tasks from
   OpenAI. Without an API key or network connection, the reflection is saved and
   the app explains that adaptation cannot currently be generated.
5. **Persist locally:** profile, roadmap, completed task IDs, and reflection are
   stored in browser `localStorage`, so they survive a page refresh.
6. **Work offline:** [public/demoData.json](public/demoData.json) supplies static
   fallback roadmaps. The app also handles unavailable API requests and loads
   fallback data.

## Demo authentication

The app has browser-only sign-up, log-in, and sign-out screens. Accounts are
saved in `localStorage`, passwords are salted and hashed with Web Crypto before
storage, and the active account is stored in a browser session.

This authentication is appropriate for a competition prototype or local demo.
It is **not production authentication**: browser storage can be inspected or
modified, and no server-side identity or secure session system is used. Use a
backend identity provider, server-side password hashing, secure HTTP-only
cookies or tokens, and authorization checks before handling real accounts or
sensitive data.

## Technology

- React 19 and Vite for the user interface
- Node.js built-in HTTP server for `/api/roadmap` and `/api/adapt`
- Browser `localStorage` for persistent client state
- Optional OpenAI GPT-4o API integration
- Static JSON emergency roadmaps

## Prerequisites

- Node.js 18 or newer
- npm

## Install

From the project root:

```powershell
npm.cmd install
```

## Run during development

The existing app in this environment may already use port 5173. This app is
configured for separate ports:

- React/Vite: `http://localhost:5174`
- Node API: `http://localhost:3002`

Start both processes:

```powershell
npm.cmd run dev
```

Then open `http://localhost:5174/`.

If port 5174 or 3002 is already occupied, stop the other process or change
`port` in [vite.config.js](vite.config.js) and `PORT`/the API target in
[vite.config.js](vite.config.js). Two servers cannot listen on the same port.

## Optional OpenAI setup

Set an API key in the terminal before starting the server:

```powershell
$env:OPENAI_API_KEY="your-key"
npm.cmd run dev
```

The Usage tab reports provider-returned prompt, completion, and total tokens
for successful AI requests. Its displayed dollar amount is a clearly labeled
planning estimate, not a provider invoice. The estimate assumes $5 per million
prompt tokens and $15 per million completion tokens for GPT-4o; actual provider
pricing and cached-token rules can differ. Usage is stored in browser local
state for this prototype.

When no key is set, the app uses fallback tasks and remains usable. Do not
commit API keys to source control.

## Build and run production

```powershell
npm.cmd run build
npm.cmd start
```

The production server defaults to `http://localhost:3002`. The Vite build must
exist in `dist/` before starting the production server.

To use another production port:

```powershell
$env:PORT="3003"
npm.cmd start
```

## Offline fallback

The static roadmaps are in [public/demoData.json](public/demoData.json). In
development, Vite serves this file. In a production build, Vite copies it into
`dist/`. Test offline behavior by starting the app, generating a roadmap, then
disconnecting network access; a previously working local/static app should still
load and can use the fallback.

## Main project files

- [src/App.jsx](src/App.jsx) - UI, application state, API calls, and reflection flow
- [src/styles.css](src/styles.css) - responsive visual design
- [server/index.js](server/index.js) - API routes, optional OpenAI integration,
  fallback roadmaps, and production static-file serving
- [public/demoData.json](public/demoData.json) - offline emergency roadmaps
- [vite.config.js](vite.config.js) - Vite and API proxy configuration

## Verification

```powershell
npm.cmd run build
```

To verify the API when its server is running:

```powershell
curl.exe -X POST "http://localhost:3002/api/roadmap" ^
  -H "Content-Type: application/json" ^
  -d "{\"skill\":\"Guitar\",\"level\":\"Absolute Beginner\",\"goal\":\"Play an easy song\",\"time\":20,\"budget\":\"Free\"}"
```
