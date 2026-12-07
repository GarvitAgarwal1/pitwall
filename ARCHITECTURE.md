# Pitwall Architecture & Developer Guide

Welcome to **Pitwall** — an unofficial, full-stack Formula 1 telemetry, multi-era analytics (1950–2026), and 2027 readiness platform. This guide explains how every piece fits together so you can confidently maintain and extend the codebase.

---

## 1. Folder Structure

```text
pitwall/
├── .env.example                 # Copy to .env for custom ports, Postgres URL, or Redis
├── Makefile                     # Shortcuts: make dev-backend, make dev-frontend, make migrate, make test
├── docker-compose.yml           # Full Docker stack (Postgres 16 + Redis 7 + FastAPI + Vite)
│
├── backend/                     # Python 3.13 + FastAPI + SQLAlchemy 2.0 + Alembic
│   ├── alembic/                 # Database schema migrations (run: alembic upgrade head)
│   ├── data/
│   │   └── pitwall.db           # Anchored local SQLite WAL database (never duplicated by CWD)
│   ├── app/
│   │   ├── main.py              # FastAPI entrypoint, CORS, timing middleware, router mounting
│   │   ├── core/                # Config (BaseSettings), SQLAlchemy engine, Cache layer, Logging
│   │   ├── models/              # ORM tables (Circuit, Driver, Result, CacheEntry, ReplayFrame, etc.)
│   │   ├── clients/             # External HTTP clients (jolpica.py, openf1.py, rss.py)
│   │   ├── data/                # Versioned seed JSONs (season_2026.json, season_2027.json)
│   │   ├── repositories/        # Data access (1950–2027 standings, races, teams, seed fallback)
│   │   ├── services/            # Business logic (analytics, race_service, replay_engine, live_hub, strategy)
│   │   └── api/v1/endpoints/    # Thin HTTP/WebSocket/SSE handlers under /api/v1/*
│   └── tests/                   # Pytest unit & integration suite
│
└── frontend/                    # React 18 + Vite + Tailwind CSS + Recharts
    ├── public/circuits/         # High-resolution .webp circuit track maps
    └── src/
        ├── App.jsx              # Root router + PreferencesProvider wrapper
        ├── api/                 # Domain API clients (http.js, analyticsApi.js, domainApis.js, telemetryApis.js)
        ├── store/               # Persisted user preferences (theme, timezone, units, spoiler-free, timing columns)
        ├── utils/               # Formatters (lap times, timezone conversion, km/h <-> mph), 2027 drivers & colors
        ├── components/
        │   ├── ui/              # Design-system primitives (StatCard, SectionHeader, EraNotice, SeasonSelect)
        │   ├── layout/          # AppShell, Sidebar, TopHeader (global season picker & 2027 countdown)
        │   ├── common/          # Modal (document.body portal), DriverAvatar, ErrorBoundary
        │   └── visualizations/  # Shared TimingTower & TrackMap used by both Live & Replay
        ├── features/            # Self-contained feature views (home, analytics, live-replay, standings, calendar, teams, circuits, strategy, settings)
        └── pages/               # Route entrypoints delegating cleanly to src/features/*
```

---

## 2. End-to-End Data Flow

```text
React Component (src/features/*)
   │  calls typed domain helper
   ▼
Frontend API Client (src/api/*.js -> Axios baseURL /api/v1)
   │  proxied by Vite (dev) or direct CORS (prod)
   ▼
FastAPI Endpoint (backend/app/api/v1/endpoints/*.py)
   │  validates params, delegates immediately
   ▼
Service Layer (backend/app/services/*.py)
   │  runs domain math (degradation, track dominance, H2H, pit strategy, replay frames)
   ▼
Repository Layer (backend/app/repositories/*.py)
   │  1. Checks L1 Memory / L2 SQLite (or Redis) Cache (core/cache.py)
   │  2. Queries Jolpica-F1 (1950–2026) or OpenF1 (2023–2026) (clients/*.py)
   │  3. Falls back cleanly to DB Snapshots or season_2026.json / season_2027.json
   ▼
SQLAlchemy 2.0 DB (backend/data/pitwall.db locally with WAL mode, or PostgreSQL via DATABASE_URL)
```

---

## 3. Temporal Rules & Eras

| Era | Data Source | Behavior |
| :--- | :--- | :--- |
| **1950–1957** | Jolpica-F1 | Full WDC & Race Results. Constructors' tab shows a clean notice (WCC began in 1958). |
| **1958–2022** | Jolpica-F1 | Full WDC, WCC, Qualifying (1994+), H2H, & Season Explorer. Analytics Tabs A & B display an era boundary notice ("Telemetry available for 2023–2026"). |
| **2023–2026** | Jolpica + OpenF1 | Full high-frequency lap pace, tyre stints, speed/throttle/brake traces, TrackMap replay, and 2026 Final Snapshot (`season_2026.json` — Champions: Kimi Antonelli & Mercedes). |
| **2027** | `season_2027.json` + Live Jolpica | 11-team / 22-driver grid, Pre-Season Testing (Feb 24–27, 2027), and 24-round schedule with Sprint badges, local timezone conversion, and `.ics` calendar export. |

---

## 4. Local Development & Verification Commands

- **Backend Dev Server**:
  ```bash
  cd pitwall/backend
  ../.venv/Scripts/python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
  ```
- **Apply Database Migrations**:
  ```bash
  cd pitwall/backend
  ../.venv/Scripts/python.exe -m alembic upgrade head
  ```
- **Frontend Dev Server**:
  ```bash
  cd pitwall/frontend
  npm run dev
  ```
- **Run Backend Tests**:
  ```bash
  cd pitwall/backend
  ../.venv/Scripts/python.exe -m pytest tests -q
  ```
- **Build Production Frontend**:
  ```bash
  cd pitwall/frontend
  npm run build
  ```

---

## 5. How to Add a Brand-New Feature in the Future

### Adding a Backend Endpoint (`/api/v1/my-feature`)
1. **Repository** (`app/repositories/`): Add data loading/API fetching/DB snapshot methods.
2. **Service** (`app/services/`): Implement pure business calculations and era guards.
3. **Endpoint** (`app/api/v1/endpoints/my_feature.py`): Define an `APIRouter(prefix="/my-feature")` with Pydantic request/response models.
4. **Mount** (`app/api/v1/__init__.py`): Import and `api_v1_router.include_router(my_feature_router)`.

### Adding a Database Table or Column
1. Edit ORM classes in `backend/app/models/models.py` (stick to standard SQLAlchemy 2.0 types so SQLite and PostgreSQL both work).
2. Generate migration: `alembic revision --autogenerate -m "describe_change"`.
3. Inspect the generated file in `backend/alembic/versions/` and apply: `alembic upgrade head`.

### Adding a Frontend Page
1. **API Client**: Add functions to `src/api/` using `http.get(...)`.
2. **Feature View**: Create `src/features/my-feature/MyFeatureView.jsx` using dual-theme Tailwind classes (`bg-white dark:bg-[#12161F]`) and `usePreferences()` if units/timezone/theme apply.
3. **Page Wrapper & Route**: Add `src/pages/MyFeaturePage.jsx`, lazy-load it in `src/App.jsx`, and add its entry to `NAVIGATION_ITEMS` in `src/components/layout/Sidebar.jsx`.
