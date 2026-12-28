# Ephany UI

Ephany UI is the open-source React + Vite frontend for the Ephany Framework.  
It provides a modern, developer-friendly interface for browsing and interacting with asset data exposed by any Ephany Framework backend.

The UI is fully decoupled from the API which means frontend developers can point it to their own self-hosted Ephany Framework deployment.

This repo is designed for clarity, extensibility, and rapid launch.

---

## Features

- Vite-powered React application with instant dev startup
- TypeScript-first codebase
- Clean API client architecture (no fetch calls inside components)
- Local environment configuration via `.env` (gitignored)
- Calls any Ephany Framework API directly, set by one environment variable
- Optional mock-data mode for offline development
- Simple structure that welcomes community contributions

---

# Quickstart

## Prerequisites
- Node.js 24 LTS (recommended), or 22.18 or newer on the 22 line. Node 18 and
  20 are not supported by the current Vite and ESLint releases
- npm 10+

The app needs a browser from 2023 or later (Chrome 111, Safari 16.4 or
Firefox 128, or newer), because it is styled with Tailwind CSS 4.

## Setup

```
git clone https://github.com/TripleZeroLabs/Ephany-UI-React.git
cd Ephany-UI-React
```

Create your environment file:

```
cp .env.example .env
```

Update the VITE settings in the new `.env` file. If developing locally, most
settings can stay the same — point `VITE_API_BASE_URL` at your Ephany Framework
backend and you are done.

No API key is required. The app signs in as a user: log in through the UI and it
stores a DRF token. Create an account on the backend with:

```
python manage.py createsuperuser
```

> Do not put an API key in `.env`. Vite inlines `VITE_*` values into the built
> JavaScript bundle, so any key placed there is readable by everyone who loads
> the app. API keys belong in clients that can keep a secret — the Revit plugin,
> CLI scripts, the Smartsheet sync commands.

Install dependencies:

```
npm install
```

Start the dev server:

```
npm run dev
```

Visit the URL printed in your terminal (usually `http://localhost:5173`).

By default, the app will point to `http://localhost:8000` unless you change it in `.env`.

---

# Environment Variables

All runtime configuration occurs through `.env` files.  
These values must start with `VITE_` to be available to the frontend.

### `.env.example`

```
# The address of your Ephany Framework API, used exactly as given.
VITE_API_BASE_URL=http://localhost:8000

# Use mock data instead of a real API for offline development
VITE_USE_MOCK_DATA=false
```

### `.env` is gitignored  
Each developer creates their own `.env` and modifies it based on their API host.

Examples:

To use your live Ephany API:

```
VITE_API_BASE_URL=https://api.yourdomain.com
```

To use a local Ephany Framework instance:

```
VITE_API_BASE_URL=http://localhost:8000
```

---

# How API Calls Work

The app calls the API directly at `VITE_API_BASE_URL`, in development and in
production. The value is used exactly as given, so include a path only if your
server has one. The app needs Framework 0.4.0 or newer, which serves the API at
the root.

The app and the API are on different origins, so the Framework must list the
app's address in `CORS_ALLOWED_ORIGINS`. `http://localhost:5173` is already
there.

Vite builds the value into the bundle. `npm run build` fails if it is not set.

---

# Project Structure

```
src/
  api/
    client.ts       # Centralized fetch wrapper
    assets.ts       # Asset-specific API calls
  components/
    ...             # Shared UI components
  pages/
    AssetsPage.tsx  # Example route-level page
  mock/
    assets.json     # Sample asset data for offline mode
  App.tsx
  main.tsx
```

### Conventions

- **No direct fetch calls inside React components.**  
  All HTTP logic belongs in `src/api`.

- **Page-level components** go in `src/pages`.

- **Reusable UI components** go in `src/components`.

- **Mock mode** is enabled when `VITE_USE_MOCK_DATA=true`.

---

# Development Workflow

### Format code
```
npm run format
```

### Lint the project
```
npm run lint
```

### Enable mock data for offline mode
```
VITE_USE_MOCK_DATA=true npm run dev
```

### Build for production
```
npm run build
```

The build writes `dist/version.json`. Open tabs poll it and offer a refresh
when a new build is deployed.

---

# Versions and releases

The footer shows both versions, for example `UI v0.4.0 · API v0.4.0`. Hover
over it to see the commit each one was built from.

- **UI version:** `"version"` in `package.json`. The commit comes from the
  build host (`VITE_APP_COMMIT`, `GIT_SHA`, or the host's own variable), or
  from `git`.
- **API version:** read from the server's `GET /version/`.
- **Minimum API version:** `MIN_API_VERSION` in `src/appVersion.ts`. If the
  server is older, every page shows a banner saying the server needs updating.
  Raise it when the app starts relying on something a Framework release added
  or changed.

To release: set `"version"` in `package.json`, commit, tag that commit
`v<version>` and push the tag. The UI and the Framework have separate
versions; `MIN_API_VERSION` is what ties them together.

---

# Contributing

We welcome community contributions. Please follow these guidelines:

### 1. Setup
Follow the Quickstart steps above.

### 2. Code style
- Use TypeScript for all new code.
- Run `npm run lint` and `npm run format` before submitting a PR.
- Keep API and UI logic separate (use `src/api`).

---

# License

Licensed under the AGPL-3.0. Modifications and network-deployed versions must remain open source under the same license.
