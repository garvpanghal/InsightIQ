# InsightIQ — Design Principles

> These principles were derived from reading the codebase. They describe how
> the project works today — not aspirational goals. Every ticket and PR should
> preserve or strengthen them.

---

## 1. AI as Enhancement, Not Backbone

AI is used only where natural-language synthesis adds genuine value. All core
analytical work — anomaly detection, chart selection, health scoring,
recommendation logic, chart explanation — is **deterministic**. The single
AI-powered feature (Executive Summary) computes the full deterministic result
first, then asks AI to compose narrative prose from it. If AI is unavailable
or returns garbage, the deterministic result is returned unchanged.

**Why:** Deterministic analysis is fast, cheap, predictable, and testable. AI
is reserved for what it does well (language) and kept away from what it
doesn't (numerical reasoning). Users get reliable analytics regardless of
whether the AI provider is online.

---

## 2. Stateless, Pure Service Functions

Every service function (except `dataset_service.py`, which handles ORM
persistence) is a pure function: `DataFrame in → JSON-safe dict out`. No
side effects, no database access, no file I/O, no mutable state. Services
import only other pure functions and utilities.

**Why:** Pure functions are independently testable, composable, and safe to
call in any order. They can be used by the HTTP layer today and by a CLI,
notebook, or test harness tomorrow with zero modification.

---

## 3. Thin API Layer

Endpoint files do only three things: parse request parameters, call a service
function, and return a response (or raise an HTTP exception). Business logic,
heuristics, and data transformation all live in `services/`. Endpoints never
import Pandas, never touch DataFrames, never contain analytical logic.

**Why:** This keeps endpoints readable at a glance. Every endpoint is ~5-20
lines. Swapping the transport layer (REST → GraphQL → gRPC) would mean
replacing only the endpoints; the services stay untouched.

---

## 4. Registry Pattern for Extensibility

All pluggable subsystems use a registry — a dict or list mapping names to
callables:

- **AI providers** (`provider_factory.py`): `"gemini" → GeminiProvider`, etc.
- **Chart explainers** (`chart_explain_service.py`): `"histogram" → explain_histogram`, etc.
- **Recommendation builders** (`recommendation_service.py`): ordered list of builder functions.

Adding a new variant means implementing the interface and adding **one
registry entry**. No switch statements, no if-chains, no changes to calling
code.

**Why:** New chart kinds, AI backends, or recommendation types can be added
without modifying existing code. The dispatch is data-driven, not
control-flow-driven.

---

## 5. Never Pass Raw Data to AI

The `context_builder.py` module converts DataFrames into structured JSON
summaries before anything reaches an AI provider. The AI never sees
individual rows, column values, or raw customer data — only pre-digested
aggregates, counts, percentages, and metadata.

**Why:** This keeps prompts small, prevents hallucination on raw data,
avoids sending sensitive data to third-party APIs, and gives every AI
feature the same canonical view of "what's true about this dataset."

---

## 6. Per-Section Fallback (Not All-or-Nothing)

The Executive Summary computes seven independent sections. Each section is
sent to the AI for enhancement, but if the AI omits or malforms any single
section, **only that section** falls back to the deterministic version. The
rest of the AI output is preserved.

**Why:** A partial failure is better than a total failure. If the AI
generates great insights but forgets the conclusion, the user still sees
those insights plus a deterministic conclusion. No single point of AI
failure can collapse the entire feature.

---

## 7. Container/Presentational Separation (Frontend)

Page components (`page.tsx`) own all data fetching, loading states, and
error handling. Child components (DatasetHero, HealthScoreCard,
AiInsightsWorkspace, VisualAnalytics) receive data as props and emit
callbacks upward. No child component calls `fetch`, `useEffect` for data,
or imports the API client.

**Why:** Data flow is unidirectional and predictable. Child components are
reusable in different contexts (a different page, a modal, a test). Loading
and error states are centralized and consistent.

---

## 8. No Global State Library

All data fetching uses `useState` + `useEffect` at the page level. There is
no Redux, Zustand, React Query, or any global state container. UI state
(open/closed accordions) uses local component state, with `sessionStorage`
as optional persistence for user preferences.

**Why:** The application's data shape is simple and hierarchical (one
dataset → its analytical outputs). A global store would add indirection
without benefit. The page component is the single source of truth for all
dashboard data, and props flow down cleanly from there.

---

## 9. Filter Cascade as a First-Class Concept

Filters are a `FilterMap` type (`Record<string, string[] | {min, max}>`)
that flows through the entire system:

- Backend: `_apply_filters()` in `viz_service.py` handles both categorical
  (`isin`) and numeric (range) filtering with the same logic used by every
  service.
- Frontend: `FiltersPanel` produces the `FilterMap`, which is passed to the
  page's state and sent to every POST endpoint.

**Why:** A single filter shape means one parsing path, one testing surface,
and no ambiguity about "what does a filter mean for this feature?" The user
who filters by "Region = West" gets consistent filtered results in charts,
health score, executive summary, and recommendations.

---

## 10. Semantic Dtype Detection as a Foundation

The `profiler._semantic_dtype()` function classifies every column into one
of five types: `numeric | categorical | datetime | boolean | text`. This
single classification drives chart selection (numeric → histogram,
categorical → bar/pie), filter options (categorical with ≤30 values → chips,
numeric → range inputs), and all downstream analysis (outlier detection
skips categorical columns, trend detection requires a datetime column).

**Why:** Column type inference is the root decision that every other
analytical heuristic depends on. Making it a single, centralized function
means fixing a misclassification (e.g., a ZIP code that looks numeric but
is really categorical) fixes every downstream feature at once.

---

## 11. Design Tokens as CSS Custom Properties

All visual design decisions live in CSS custom properties in
`globals.css`, not in JavaScript or Tailwind arbitrary values. Colors,
spacing, shadows, border radii, font sizes, durations, and z-indices are
all defined as `--variable` names with light/dark theme variants. The
Tailwind config maps these into utility classes.

**Why:** Theme switching is a single class toggle (`.dark`). Design
consistency is enforced at the variable level, not by developer discipline.
A brand color change means updating one value, not hundreds of class names.

---

## 12. JSON Safety on Every Response Boundary

Every service function normalizes its return values through `_safe()` or
`_json_safe()` helpers that convert:

- `NaN` → `null`
- `Infinity` / `-Infinity` → `null`
- `numpy` scalars → Python scalars
- `pandas.Timestamp` → ISO string
- `numpy.bool_` → Python `bool`

This is done **in the service layer**, not at the API boundary.

**Why:** Pandas/NumPy types are not JSON-serializable. Catching this at
every response boundary instead of once at the endpoint prevents a
`TypeError: Object of type int64 is not JSON serializable` crash at
runtime. It also means services can be called from non-HTTP contexts
(notebooks, tests) without serialization surprises.

---

## 13. Two-Phase Independent Loading

The dashboard loads in two parallel batches:

1. **Core data** (always loads): dataset detail, preview, filter options,
   Data Detective insights — these populate the hero card, chart toolbar,
   filters sidebar, and insight list.
2. **Enhanced analysis** (loads after core, re-fetches on filter change):
   auto-charts, health score, executive summary, recommendations.

The Data Detective runs in its own effect with independent error handling —
a failure there never blocks the dashboard from rendering.

**Why:** The user sees something useful immediately (the dataset's shape,
raw data, and available filters) before waiting for AI or chart generation.
A slow or failed analysis never produces a blank page.

---

## 14. Modular by Section (Builder Pattern)

Each multi-section feature composes its output from small, independent
builder functions:

- Executive Summary: `_build_overview`, `_build_measure_findings`,
  `_build_segment_findings`, `_build_opportunities`, etc.
- Health Score: `_score_completeness`, `_score_consistency`,
  `_score_data_quality`, `_score_reliability`, `_score_risk`.
- Recommendations: 10 registered builders in `_BUILDERS`.
- Chart Explain: 7 registered explainers in `_EXPLAINERS`.

Each builder has a single responsibility and returns a well-defined slice of
the final response.

**Why:** Adding a new section to any feature means adding one function and
one registry entry. No existing builder needs to change. Each builder can be
tested in isolation.

---

## 15. Shared AI Persona

All AI features use the same system prompt from
`prompt_builder.BASE_SYSTEM_PROMPT` — a Senior Data Analyst persona with
rules about never inventing facts, never sounding like an AI, always
interpreting rather than repeating statistics, and using precise,
consulting-grade language. Features extend this persona with
`extra_instructions` but never replace it.

**Why:** A single voice across all AI-generated content builds user trust.
The executive summary, chart explanations, and future chat features should
sound like the same analyst wrote them. Duplicating or customizing the
persona per feature would produce inconsistent tone and quality.
