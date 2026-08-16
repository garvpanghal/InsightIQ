# InsightIQ — Architecture & Codebase Overview

> Updated: 2026-08-17
> Purpose: Onboarding context for future development work

---

## 1. Overall Architecture

### Stack Overview

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | **Next.js 14** (App Router) · TypeScript · Tailwind CSS · shadcn/ui | UI rendering, routing, interactivity |
| Backend | **FastAPI** · Pydantic v2 · SQLAlchemy 2 | REST API, business logic, data analysis |
| Data | **Pandas** · **NumPy** | DataFrame manipulation, profiling, statistical analysis |
| Visualization | **Plotly Express** (backend) + **react-plotly.js** (frontend) | Chart generation and rendering |
| AI Backend | **Google Gemini** (default) · OpenAI · Anthropic (pluggable) | Natural-language analysis, narrative generation |
| Storage | **SQLite** (metadata) · local filesystem (uploaded files) | Persistence, swappable to Postgres via `DATABASE_URL` |

### Monorepo Layout

```
insightiq/
├── frontend/                    # Next.js 14 application
│   ├── app/                     # App Router pages
│   │   ├── layout.tsx           # Root layout (fonts, theme provider, sonner toaster)
│   │   ├── globals.css          # Design tokens, utilities, theme
│   │   ├── (marketing)/         # Landing page route group
│   │   │   ├── layout.tsx       # Marketing layout (landing nav)
│   │   │   └── page.tsx         # Landing page (hero, features, demo, CTA)
│   │   └── (app)/               # App route group (authenticated/persistent nav)
│   │       ├── layout.tsx       # App layout (app nav, max-width container)
│   │       ├── page.tsx         # Dashboard list (/dashboard)
│   │       ├── upload/
│   │       │   └── page.tsx     # Upload page (/upload)
│   │       └── dashboard/[id]/
│   │           └── page.tsx     # Dataset detail dashboard
│   ├── components/
│   │   ├── ui/                  # shadcn-style primitives (Button, Card, Badge, Modal, etc.)
│   │   ├── dashboard/           # DatasetHero, HealthScoreCard, FiltersPanel, etc.
│   │   ├── charts/              # VisualAnalytics, PlotlyChart, ChartGrid
│   │   ├── detective/           # Data Detective report components
│   │   ├── landing/             # Marketing page sections
│   │   ├── shared/              # Nav, ThemeProvider, FileUpload
│   │   └── recommendations/     # Recommendations panel
│   ├── lib/
│   │   ├── types.ts             # TypeScript interfaces (matching backend Pydantic schemas)
│   │   ├── api.ts               # Typed fetch wrapper for all API endpoints
│   │   └── utils.ts             # Shared utilities (formatting, debounce, etc.)
│   └── (config files)           # tailwind.config.ts, tsconfig.json, next.config.mjs, package.json
│
├── backend/                     # FastAPI application
│   ├── app/
│   │   ├── main.py              # FastAPI app factory, CORS, startup
│   │   ├── core/
│   │   │   ├── config.py        # Pydantic Settings (env vars, AI provider config)
│   │   │   └── database.py      # SQLAlchemy engine, session, Base, init_db()
│   │   ├── api/v1/
│   │   │   ├── router.py        # Aggregates all endpoint modules
│   │   │   └── endpoints/       # One file per resource:
│   │   │       ├── datasets.py          # Upload, list, detail, preview, delete
│   │   │       ├── visualize.py         # Auto-charts, filter options
│   │   │       ├── detective.py         # Data Detective insights
│   │   │       ├── health_score.py      # Business Health Score
│   │   │       ├── executive_summary.py # Executive summary
│   │   │       ├── chart_explain.py     # Per-chart explanation
│   │   │       ├── recommendations.py   # Actionable recommendations
│   │   │       └── ai_status.py         # AI provider health
│   │   ├── models/
│   │   │   └── dataset.py       # SQLAlchemy ORM model (Dataset)
│   │   ├── schemas/             # Pydantic request/response DTOs (one per endpoint area)
│   │   ├── services/
│   │   │   ├── dataset_service.py          # Upload, list, profile, preview, delete
│   │   │   ├── viz_service.py              # Auto-chart generation, filter logic
│   │   │   ├── detective_service.py        # Deterministic anomaly/pattern detection
│   │   │   ├── health_score_service.py     # Heuristic quality score (5 sub-scores)
│   │   │   ├── executive_summary_service.py # Business narrative (AI + deterministic fallback)
│   │   │   ├── recommendation_service.py   # Business recommendations (deterministic)
│   │   │   ├── chart_explain_service.py    # Per-kind chart explanation (deterministic)
│   │   │   └── ai/                         # AI provider abstraction layer
│   │   │       ├── base.py                 # Abstract AIProvider interface
│   │   │       ├── provider_factory.py     # Registry + factory (gemini/openai/anthropic)
│   │   │       ├── engine.py               # Shared orchestration (retry, JSON repair, logging)
│   │   │       ├── prompt_builder.py        # System persona + user prompt composition
│   │   │       ├── context_builder.py       # Structured JSON context (no raw DataFrames)
│   │   │       ├── gemini_provider.py       # Google Gemini implementation
│   │   │       ├── openai_provider.py       # OpenAI implementation
│   │   │       ├── anthropic_provider.py    # Anthropic implementation
│   │   │       └── exceptions.py            # AI-specific error types
│   │   └── utils/
│   │       ├── file_handler.py  # CSV/XLSX reading, extension validation
│   │       └── profiler.py      # DataFrame profiling (stats, column profiles, dtype detection)
│   ├── requirements.txt
│   └── tests/
│
├── README.md
├── ARCHITECTURE.md              # Architecture and implementation overview
├── DESIGN-PRINCIPLES.md         # UI/UX design principles
└── .gitignore
```

---

## 2. Application Workflow

### End-to-End: Upload → Dashboard

```
User                    Frontend (Next.js)           Backend (FastAPI)              Storage
 │                           │                            │                            │
 ├─ Drag CSV/Excel ──────►   │                            │                            │
 │                           ├─ POST /datasets/upload ──► │                            │
 │                           │                            ├─ validate_extension()      │
 │                           │                            ├─ save file ──────────────► │
 │                           │                            ├─ read_dataframe() ───────► │
 │                           │                            ├─ create Dataset ORM ──────► │
 │                           │◄─── UploadResponse ────────┤                            │
 │                           │                            │                            │
 │  Redirect to /dashboard/id │                            │                            │
 │                           │                            │                            │
 │  Dashboard loads ────────►│                            │                            │
 │                           │                            │                            │
 │  ┌─ Parallel batch #1 ─┐  │                            │                            │
 │  │ GET /datasets/{id}   ├─►├─ build_detail() ──────────►│                            │
 │  │ GET /datasets/{id}   │  │    ├─ load_dataframe() ───►├──── read file ───────────► │
 │  │   /preview           │  │    ├─ compute_stats()      │                            │
 │  │ GET /visualize/{id}  │  │    └─ profile_all()        │                            │
 │  │   /options           │  │                            │                            │
 │  └──────────────────────┘  │◄─── DatasetDetail ─────────┤                            │
 │                            │◄─── DatasetPreview ────────┤                            │
 │                            │◄─── FilterOptions ─────────┤                            │
 │                            │                            │                            │
 │  ┌─ Independent fetch ──┐ │                            │                            │
 │  │ GET /detective/{id}   ├─►├─ analyze_dataset() ──────►│                            │
 │  └──────────────────────┘  │◄─── DetectiveResponse ─────┤                            │
 │                            │                            │                            │
 │  ┌─ Parallel batch #2 ─┐  │  (also re-fetches on filter │                            │
 │  │ POST /visualize/{id} │  │   change)                  │                            │
 │  │   /auto              ├─►├─ auto_visualize() ────────►│                            │
 │  │ POST /health-score/  ├─►├─ compute_health_score() ──►│                            │
 │  │ POST /executive-     ├─►├─ generate_exec_summary() ─►│                            │
 │  │   summary/           │  │    ├─ build_context() ────►│                            │
 │  │ POST /recommendations├─►├─ generate_recommendations► │                            │
 │  └──────────────────────┘  │◄─── ChartSpec[] ───────────┤                            │
 │                            │◄─── ExecutiveSummary ──────┤                            │
 │                            │◄─── HealthScore ───────────┤                            │
 │                            │◄─── Recommendations ───────┤                            │
 │                            │                            │                            │
 │  Renders dashboard ───────►│                            │                            │
 │  (DatasetHero +            │                            │                            │
 │   HealthScoreCard +        │                            │                            │
 │   AiInsightsWorkspace +    │                            │                            │
 │   VisualAnalytics)         │                            │                            │
```

### Key Design Decisions in the Workflow

1. **Two-phase loading**: Deterministic Executive Summary and Recommendations content can render first; AI enhancement upgrades the narrative in place when the provider responds. Dataset title/description follows the same pattern.
2. **Shared deterministic analysis**: The analysis bundle computes profiling, classification, Data Detective, Health Score, and column-role inference once per dataset/filter combination and is shared across services through `analysis_cache`.
3. **Layered caching**: Parsed DataFrames, computed endpoint results, and analysis bundles use bounded in-process caches. Dataset deletion invalidates all cache namespaces for that dataset.
4. **Filters cascade**: Filter changes still request charts, Health Score, Executive Summary, and Recommendations for the active filter set. The backend reuses cached deterministic work where possible.
5. **AI is optional**: AI-enhanced features preserve deterministic content when the provider is unavailable, fails, or returns unusable structured output.

---

## 3. Major Dashboard Sections

### Page Layout (`page.tsx`)

```
┌────────────────────────────────────────────────────────────────────┐
│  ┌───────────────┐  ┌─────────────────────────────────────────────┐│
│  │  DatasetHero  │  │          HealthScoreCard                     ││
│  │  (col-span 3) │  │          (col-span 7)                        ││
│  └───────────────┘  └─────────────────────────────────────────────┘│
│                                                                    │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │              AI Insights Workspace                           │  │
│  │  ┌────────────────────────────────────────────────────────┐  │  │
│  │  │  AI Briefing & Overview       (collapsible accordion)  │  │  │
│  │  ├────────────────────────────────────────────────────────┤  │  │
│  │  │  Opportunities  │  Key Risks     (2-col grid)          │  │  │
│  │  ├────────────────────────────────────────────────────────┤  │  │
│  │  │  Detected Insights  │  Recommendations (2-col grid)    │  │  │
│  │  ├────────────────────────────────────────────────────────┤  │  │
│  │  │  Interactive Chart Analyst      (collapsible)          │  │  │
│  │  └────────────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                    │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │              Visual Analytics                                │  │
│  │  ┌─────────────┐  ┌─────────────────────────────────────┐   │  │
│  │  │  Filters    │  │  Toolbar + Chart Grid               │   │  │
│  │  │  Sidebar    │  │  ┌──────┐ ┌──────┐ ┌──────┐        │   │  │
│  │  │  (sticky)   │  │  │Chart1│ │Chart2│ │Chart3│ ...     │   │  │
│  │  │             │  │  └──────┘ └──────┘ └──────┘        │   │  │
│  │  │             │  │  ┌───────────────────────────────┐  │   │  │
│  │  │             │  │  │  Verify Raw Data (collapsed)  │  │   │  │
│  │  │             │  │  │  └─ Stats table               │  │   │  │
│  │  │             │  │  │  └─ Data preview              │  │   │  │
│  │  │             │  │  │  └─ Column profiles           │  │   │  │
│  │  └─────────────┘  │  └───────────────────────────────┘  │   │  │
│  │                   └─────────────────────────────────────┘   │  │
│  └──────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────┘
```

### Section Responsibilities

| Section | Component | Responsibility |
|---|---|---|
| **Dataset Identity** | `DatasetHero` | Displays dataset name (or AI-generated title), original filename, row/column/size summary, action buttons (Re-analyze, Upload New) |
| **Business Health Score** | `HealthScoreCard` | Shows overall quality score (0-100), 5 sub-scores (Completeness, Consistency, Data Quality, Reliability, Risk) with mini bars, AI verdict text, expandable calculation details |
| **Executive Summary** | `AiInsightsWorkspace` (summary section) | AI-generated business overview, quality highlights badge, key narrative paragraphs |
| **Opportunities & Risks** | `AiInsightsWorkspace` (2-col) | Side-by-side columns for growth-oriented findings (Opportunities) and risk warnings (Risks), each with bullet-point items |
| **Data Insights** | `AiInsightsWorkspace` (detected insights) | Scrollable list of Data Detective findings (outliers, correlations, missing data, skew, etc.), each with severity badge and explanation |
| **Recommendations** | `AiInsightsWorkspace` (recommendations) | Priority-sorted actionable recommendations with business context, expected impact, and optional "View Supporting Chart" link |
| **Chart Analyst** | `AiInsightsWorkspace` (chart explanation) | When a chart is selected, shows AI-generated overview, key findings, business interpretation, risks, and suggestions for that specific chart |
| **Visualizations** | `VisualAnalytics` | Chart grid with search/type-filter toolbar, each chart card with Explain/Expand/Export buttons; responsive grid layout |
| **Filters** | `FiltersPanel` | Sticky sidebar with categorical multi-select chips and numeric min/max range inputs; clears filters on reset |
| **Raw Data** | `VisualAnalytics` (collapsed) | Expandable section with dataset stats table, row-level data preview, and per-column profiles (type, missing %, unique values, sample values) |
| **Fullscreen Chart** | `Modal` (in VisualAnalytics) | Fullscreen overlay for any chart with Export PNG and AI Explain buttons |

---

## 4. AI Integration Points

### Current AI Usage

The current system uses AI in three narrative/interpretation features. Other analytical components remain deliberately deterministic.

| Feature | Deterministic source of truth | AI role | Fallback |
|---|---|---|---|
| **Data Detective** | Statistical detectors for anomalies and patterns | None | Deterministic by design |
| **Auto-Visualization** | Column classification and chart-selection heuristics | None | Deterministic by design |
| **Health Score** | Five weighted quality/risk sub-scores | None | Deterministic by design |
| **Executive Summary** | Statistics, profiles, insights, Health Score and business finding builders | Business narrative, dataset title and dataset description | Deterministic summary |
| **Recommendations** | Ten business-rule recommendation builders, evidence, priority and confidence | Refines narrative fields such as summary, explanation, impact and next action | Original deterministic recommendation fields |
| **Chart Explanation** | Chart-kind statistics, trends, outliers and confidence | Business interpretation, anomaly framing and actionable takeaways | Deterministic explanation |

### Shared AI architecture

```
Feature Service
      │
      ├── deterministic analysis / analysis bundle
      │
      ▼
context_builder.py
      │
      │ structured JSON context
      │
      ▼
prompt_builder.py
      │
      │ shared persona + feature instructions
      ▼
engine.py
      │
      ├── provider selection
      ├── generation
      ├── transient retry
      ├── JSON parsing + one repair attempt
      └── structured logging
      │
      ▼
provider_factory.py
      │
      ├── GeminiProvider
      ├── OpenAIProvider
      └── AnthropicProvider
      │
      ▼
AIEngineResult
      │
      ▼
Feature-specific merge
(deterministic facts preserved + AI narrative enhancement)
```

### AI provider configuration

From `backend/app/core/config.py`:

| Variable | Default | Notes |
|---|---|---|
| `AI_PROVIDER` | `gemini` | Supported: `gemini`, `openai`, `anthropic` |
| `GEMINI_API_KEY` | empty | Required when Gemini is selected |
| `GEMINI_MODEL` | `gemini-3.5-flash` | Current default model setting |
| `OPENAI_API_KEY` | empty | Used only when OpenAI is selected |
| `OPENAI_MODEL` | `gpt-4o-mini` | Optional provider model |
| `ANTHROPIC_API_KEY` | empty | Used only when Anthropic is selected |
| `ANTHROPIC_MODEL` | `claude-3-5-haiku-latest` | Optional provider model |
| `AI_TEMPERATURE` | `0.4` | Sampling temperature |
| `AI_MAX_TOKENS` | `1536` | Default output-token limit |

### Key AI design decisions

1. **No raw row-level DataFrames**: `context_builder.py` converts the working DataFrame and analysis results into structured JSON context before a provider is called.
2. **Deterministic-first**: Numerical findings, quality scores, recommendation evidence and chart statistics are computed before AI enhancement.
3. **Per-field/per-section fallback**: AI output is merged selectively. Missing or invalid AI fields do not replace valid deterministic content.
4. **Shared persona and engine**: Executive Summary, Recommendations and Chart Explain use the same provider abstraction, prompt persona, context builder, retry/parsing behavior and logging.
5. **Provider independence**: Feature services do not contain provider-specific SDK logic; provider selection is centralized in the factory/configuration layer.
6. **Asynchronous user experience**: The frontend can render deterministic Executive Summary/Recommendations content immediately and upgrade it in place when AI responses arrive.

## 5. Frontend-Backend Communication

### Transport

- **Pure HTTP REST** — no WebSockets, no GraphQL, no Server-Sent Events
- Frontend uses the native `fetch()` API wrapped in a typed `api` client (`frontend/lib/api.ts`)
- Base URL: `NEXT_PUBLIC_API_URL` env var or `http://localhost:8000/api/v1` default
- CORS configured to accept `http://localhost:3000` and `http://127.0.0.1:3000`

### Request Patterns

| Method | Pattern | Example |
|---|---|---|
| `GET` | Read-only data | `/datasets/{id}`, `/datasets/{id}/preview`, `/detective/{id}` |
| `POST` | Action with body | `/datasets/upload` (FormData), `/visualize/{id}/auto` (JSON filters) |
| `DELETE` | Resource deletion | `/datasets/{id}` |

### Filter-Dependent Communication

Filters are sent as a `FilterMap` JSON body on POST requests to 4 endpoints:
- `POST /visualize/{id}/auto` — re-generate charts
- `POST /health-score/{id}` — re-compute health score
- `POST /executive-summary/{id}` — re-generate summary
- `POST /recommendations/{id}` — re-generate recommendations

The `FilterMap` type is `Record<string, string[] | { min?: number; max?: number }>` — matching the backend Pandas filter logic in `viz_service._apply_filters()`.

### State Management in the Frontend

- **No global state library** (no Redux, Zustand, or React Query)
- All data fetching lives in the page component (`page.tsx`) using `useState` + `useEffect`
- Data flows down via props to child components
- UI state (accordion panels, expanded sections) uses local `useState` with optional `sessionStorage` persistence
- Loading states are per-feature (individual `loading` booleans), not page-level

---

## 6. Most Reusable Components & Utilities

### Frontend — UI Components (Design System)

| Component | File | Reused By |
|---|---|---|
| `Button` | `components/ui/button.tsx` | All pages and feature components |
| `Card` (+ subcomponents) | `components/ui/card.tsx` | Dashboard, landing, upload |
| `Badge` | `components/ui/badge.tsx` | Dashboard, health score, insights workspace |
| `Skeleton` | `components/ui/skeleton.tsx` | All loading states |
| `Tabs` | `components/ui/tabs.tsx` | Landing page demo, potential detail views |
| `Tooltip` | `components/ui/tooltip.tsx` | Shared utility |
| `Modal` | `components/ui/modal.tsx` | Fullscreen chart view |
| `EmptyState` (+ variants) | `components/ui/empty-state.tsx` | Dashboard list, insight sections |
| `SectionHeader` | `components/ui/section-header.tsx` | Page section headers |

### Frontend — Shared Feature Components

| Component | File | Description |
|---|---|---|
| `PlotlyChart` | `components/charts/plotly-chart.tsx` | Theme-aware Plotly chart wrapper |
| `FileUpload` | `components/shared/file-upload.tsx` | Drag-and-drop upload zone |
| `Nav` | `components/shared/nav.tsx` | App navigation with variant prop |
| `ThemeProvider` | `components/shared/theme-provider.tsx` | next-themes wrapper |
| `CircularScore` | `components/dashboard/circular-score.tsx` | SVG circular score gauge |
| `MiniScoreBar` | `components/dashboard/circular-score.tsx` | Compact horizontal bar |
| `FiltersPanel` | `components/dashboard/filters-panel.tsx` | Sidebar filter UI (categorical + numeric) |

### Frontend — Utility Functions

| Function | File | Purpose |
|---|---|---|
| `cn()` | `lib/utils.ts` | Tailwind class merging (clsx + tailwind-merge) |
| `formatInt()` | `lib/utils.ts` | Locale-formatted integer (12,345) |
| `formatPct()` | `lib/utils.ts` | Percentage formatting |
| `formatCompact()` | `lib/utils.ts` | Compact notation (1.2K, 1.5M) |
| `humanBytes()` | `lib/utils.ts` | Human-readable file size |
| `formatRelativeTime()` | `lib/utils.ts` | Relative timestamps ("2h ago") |
| `debounce()` / `throttle()` | `lib/utils.ts` | Rate limiting |
| `isEmpty()`, `deepClone()`, `omit()`, `pick()` | `lib/utils.ts` | Object utilities |

### Backend — Shared Functions

| Function | File | Purpose | Used By |
|---|---|---|---|
| `_apply_filters()` | `viz_service.py` | Filter DataFrame by FilterMap | viz, detective, health_score, exec_summary, recommendations, context_builder |
| `_classify_columns()` | `viz_service.py` | Bucket columns by semantic type | All services |
| `compute_stats()` | `profiler.py` | Aggregate dataset statistics | dataset_service, context_builder, all services |
| `profile_all()` / `profile_column()` | `profiler.py` | Per-column metadata | dataset_service, context_builder, chart_explain_service |
| `_semantic_dtype()` | `profiler.py` | Map pandas dtype → semantic type | All profiling |
| `_iqr_outlier_mask()` | `detective_service.py` | IQR-based outlier detection | detective, health_score, context_builder, chart_explain |
| `build_context()` | `ai/context_builder.py` | Structured AI context (no raw DataFrames) | executive summary, recommendations, chart explain |
| `find_measure_column()` / `find_dimension_column()` / `find_segment_column()` | `column_roles.py` | Shared column-role inference | executive summary, recommendations, analysis bundle |

---

## 7. Architectural Patterns

### 1. Layered Architecture (Backend)

```
API Layer (endpoints)       → HTTP concerns only (validation, status codes)
    ↓
Service Layer (services/)   → Pure business logic (DataFrame in, JSON out)
    ↓
Utility Layer (utils/)      → Low-level operations (file I/O, profiling, dtype detection)
```

Each layer depends only on the one below it. Services never import from endpoints.

### 2. Strategy Pattern — AI Providers

The `AIProvider` abstract base class defines a single `generate()` interface. Three concrete implementations exist (Gemini, OpenAI, Anthropic). The `provider_factory.py` uses a registry dict to select the right provider at runtime based on the `AI_PROVIDER` config value. Adding a new provider means: implement the interface, add one line to the registry — no calling code changes.

### 3. Registry Pattern

Three registries in the backend use the same pattern — a dict mapping string keys to callables:
- **Provider registry** (`provider_factory.py`): `{"gemini": "GeminiProvider", "openai": "OpenAIProvider", ...}`
- **Chart explainer registry** (`chart_explain_service.py`): `{"histogram": _explain_histogram, "bar": _explain_bar, ...}`
- **Recommendation builder registry** (`recommendation_service.py`): `[_build_revenue_optimization, _build_profit_improvement, ...]` (list, not dict — ordered iteration)

### 4. Builder Pattern — Executive Summary

The executive summary is composed by multiple small builder functions, each responsible for one section (`_build_overview`, `_build_measure_findings`, `_build_segment_findings`, `_build_opportunities`, `_build_next_steps`, `_build_conclusion`, `_build_confidence_level`). The `generate_executive_summary` function orchestrates them in sequence. Adding a new section means adding one builder function.

### 5. Stateless Service Pattern

Every service function is pure — DataFrame in, JSON-safe dict out, no side effects, no DB access, no file I/O. This makes them individually testable and independently reusable. The only exception is `dataset_service.py`, which handles ORM persistence.

### 6. Fallback Pattern

Every AI-reliant feature computes a full deterministic result *before* calling the AI, then uses the AI output as an enhancement on top. If the AI call fails (provider unavailable, network error, unparseable JSON), the deterministic result is returned unchanged. The fallback is per-section in the executive summary, not all-or-nothing.

### 7. Shared Context Pattern

All AI features use one `build_context()` function to prepare the dataset context. This ensures every feature sees the same structured view of the data — same column classifications, same outlier definitions, same quality metrics — regardless of which feature triggers the AI call.

### 8. Container/Presentational Pattern (Frontend)

The dashboard page (`page.tsx`) acts as the container: it fetches all data, manages all loading/error states, and passes data down as props. Child components (DatasetHero, HealthScoreCard, AiInsightsWorkspace, VisualAnalytics) are presentational — they render data and emit callbacks, but never fetch data themselves.

### 9. CSS Custom Properties Theming

Design tokens are defined as CSS custom properties in `globals.css` with light/dark variants. The Tailwind config maps these into Tailwind utility classes (e.g., `bg-card` → `hsl(var(--card))`). The `next-themes` ThemeProvider toggles the `.dark` class on `<html>` to switch between theme variable sets.

### 10. Compound Component Pattern (UI Primitives)

shadcn/ui-style components use the compound component pattern:
```tsx
<Card>
  <CardHeader>
    <CardTitle>...</CardTitle>
  </CardHeader>
  <CardContent>...</CardContent>
</Card>
```
This provides clear API boundaries and consistent styling across all usage sites.

---

## Appendix: Key Files Reference

| File | Lines | Purpose |
|---|---|---|
| `frontend/app/(app)/dashboard/[id]/page.tsx` | 217 | Main dashboard container — data fetching, loading, layout orchestration |
| `frontend/lib/types.ts` | 207 | All shared TypeScript interfaces |
| `frontend/lib/api.ts` | 121 | API client — every endpoint method |
| `frontend/lib/utils.ts` | 228 | Formatting and utility functions |
| `backend/app/main.py` | 44 | FastAPI app factory |
| `backend/app/core/config.py` | 75 | All environment-based configuration |
| `backend/app/services/ai/engine.py` | 388 | AI orchestration with retry and JSON repair |
| `backend/app/services/ai/context_builder.py` | 224 | Prepares structured AI context from DataFrame |
| `backend/app/services/ai/prompt_builder.py` | 81 | Shared system persona prompt |
| `backend/app/services/executive_summary_service.py` | 573 | Executive summary with AI + fallback |
| `backend/app/services/viz_service.py` | 223 | Auto-chart generation and filter logic |
| `backend/app/services/detective_service.py` | 486 | Data anomaly/pattern detection |
| `backend/app/services/health_score_service.py` | 332 | Weighted quality scoring |
| `backend/app/services/recommendation_service.py` | 562 | Business recommendations |
| `backend/app/services/chart_explain_service.py` | 481 | Per-chart deterministic explanations |
| `backend/app/services/dataset_service.py` | 121 | File upload, preview, delete, profiling |
| `backend/app/utils/profiler.py` | 115 | DataFrame profiling and dtype detection |
