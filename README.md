# ARCEFORM — Archery Performance

ARCEFORM is an archery training workspace for recording ends, reviewing session history, and exploring performance analytics.

## Project layout

```text
backend/
  data/              Local session store
  src/               Express API
frontend/
  src/
    lib/             Scoring, statistics, and shared types
    screens/         Login, new session, active session, past sessions, shot analysis, and directory
    App.tsx           Workspace shell and session workflows
    styles.css        Application styles
index.html            Vite entry point
```

## Run locally

```sh
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`; the API runs at `http://localhost:3001`. The dev frontend proxies `/api` requests to the backend.

The opening page is a **demo-only login screen**. Continue to the demo workspace does not create an account or authenticate a user. Use **Screens directory** in the sidebar to browse the available app screens.

## Checks

```sh
npm test
npm run build
```
