# InsightIQ — AI-Augmented Data Intelligence Platform

InsightIQ is a local-first data intelligence platform that turns CSV and Excel files into an interactive, business-oriented analytics workspace. Upload a dataset and InsightIQ automatically profiles it, generates visualizations, evaluates data quality, detects patterns and anomalies, produces recommendations, and uses an AI reasoning layer to turn the computed findings into business-friendly explanations.

The project is intentionally built as a portfolio-quality engineering system rather than a single AI prompt: deterministic statistical analysis remains the source of truth, while AI is used where natural-language synthesis and interpretation add value.

## What InsightIQ does

### Dataset ingestion & profiling

- Upload CSV, XLSX, or XLS files up to the configured size limit (100 MB by default).
- Store uploaded files locally and dataset metadata in SQLite.
- Automatically compute row/column counts, memory usage, missing values, duplicates, semantic column types, unique counts, samples, and numeric statistics.

### Automatic visual analytics

InsightIQ selects charts from the structure of the uploaded dataset using deterministic heuristics and renders them with Plotly. Supported chart families include histograms, bar charts, pie charts, scatter plots, line charts, box plots, and correlation heatmaps.

### Business Health Score

A 0–100 data/business health score is calculated from five deterministic dimensions:

- Completeness
- Consistency
- Data Quality
- Reliability
- Risk

The score is computed from the dataset itself rather than delegated to an LLM.

### Data Detective

Deterministic detectors identify patterns such as:

- duplicates
- constant columns
- missing-value patterns
- outliers
- skewed distributions
- strong correlations
- rare categories
- time-series spikes
- suspicious multi-column records

### AI-enhanced analysis

The AI layer currently enhances three core narrative experiences:

- **Executive Summary** — produces a business-oriented narrative, including an AI-generated dataset title and description when available.
- **Recommendations** — deterministic business rules decide which recommendations are valid; AI refines their wording, business interpretation, expected impact, and next action.
- **Chart Explain** — deterministic chart statistics remain the ground truth; AI adds business interpretation, trend/anomaly framing, and actionable takeaways.

The AI is therefore not responsible for inventing the underlying numbers. Deterministic analysis is performed first and AI operates as an interpretation/narration layer with graceful fallback.

### Interactive dashboard

The dataset dashboard combines:

- AI-generated dataset identity
- Business Health Score
- AI Briefing & Overview
- Opportunities and Risks
- Data Detective insights
- Prioritized recommendations
- Interactive chart analysis
- Chart search/type filtering
- Chart explain, expand, and export actions
- Raw-data verification with preview and column profiles
- Categorical and numeric filters

The dashboard uses a two-phase experience: deterministic content can render immediately, while AI-generated narrative enhancements arrive asynchronously and replace the deterministic wording in place.

## AI architecture

InsightIQ separates deterministic analysis from AI narration.

```text
Uploaded Dataset
      │
      ▼
Deterministic profiling / statistics / detectors / health score
      │
      ▼
Shared Analysis Bundle
      │
      ├──────────────► Dashboard / charts / recommendations evidence
      │
      ▼
Structured AI Context
(no raw row-level DataFrame sent to provider)
      │
      ▼
Shared Prompt Persona + Feature Instructions
      │
      ▼
AI Engine
(retry + JSON parsing/repair + logging)
      │
      ▼
Provider Factory
 ┌────────┼─────────┐
 ▼        ▼         ▼
Gemini  OpenAI  Anthropic
      │
      ▼
AI-enhanced narrative
      │
      ▼
Frontend
```

The provider layer uses a common `AIProvider` interface, so the selected provider is configuration-driven. Gemini is the default provider in the current configuration, with OpenAI and Anthropic implementations available as alternatives when their SDKs/credentials are configured.

Every AI-enhanced feature has deterministic fallback behavior. If the provider is unavailable, returns malformed output, or otherwise fails, the underlying deterministic result remains usable.

## Performance architecture

The dashboard originally repeated expensive file parsing and deterministic analysis across multiple endpoints. The current implementation addresses that with three bounded in-process caches:

- **DataFrame cache** — avoids repeatedly parsing the same uploaded file.
- **Result cache** — caches computed responses such as repeated executive-summary requests.
- **Analysis bundle cache** — shares profiling, column classification, Data Detective, Health Score, and column-role inference across services for the same dataset/filter combination.

The frontend also uses memoized dashboard components and a two-phase deterministic → AI enhancement flow to reduce perceived latency.

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 14, React 18, TypeScript, Tailwind CSS, shadcn-style UI, Framer Motion |
| Visualization | Plotly, react-plotly.js |
| Backend | FastAPI, Pydantic v2, SQLAlchemy 2 |
| Data analysis | Pandas, NumPy |
| Storage | SQLite metadata + local filesystem for uploaded files |
| AI | Google Gemini (default), OpenAI and Anthropic provider implementations |

## Repository structure

```text
insightiq/
├── frontend/
│   ├── app/                       # Next.js App Router pages and route states
│   ├── components/
│   │   ├── charts/                # Plotly visualization components
│   │   ├── dashboard/             # Dataset dashboard components
│   │   ├── detective/             # Data Detective UI
│   │   ├── landing/               # Landing page, demo and feature previews
│   │   ├── recommendations/       # Recommendation UI
│   │   ├── shared/                # Navigation, upload, theme components
│   │   └── ui/                    # Reusable UI primitives
│   ├── hooks/                     # Reusable React hooks
│   └── lib/                       # API client, types, utilities, design tokens
│
├── backend/
│   ├── app/
│   │   ├── api/v1/endpoints/      # HTTP/API layer
│   │   ├── core/                  # Configuration, database and caches
│   │   ├── models/                # SQLAlchemy models
│   │   ├── schemas/               # Pydantic request/response models
│   │   ├── services/              # Dataset, visualization and analysis logic
│   │   │   └── ai/                # Provider abstraction and AI engine
│   │   └── utils/                 # File handling and profiling utilities
│   ├── tests/                     # Backend tests
│   ├── storage/                   # Runtime upload directories (gitignored)
│   └── requirements.txt
│
├── .claude/                       # Project-level Claude Code settings
├── ARCHITECTURE.md                # Architecture and implementation overview
├── DESIGN-PRINCIPLES.md           # UI/UX and design principles
└── README.md
```

## Local setup

### Backend

Windows PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

macOS/Linux:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

Backend API: `http://localhost:8000`

Swagger/OpenAPI: `http://localhost:8000/docs`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:3000`

The frontend reads the backend base URL from `NEXT_PUBLIC_API_URL`. The example value is `http://localhost:8000/api/v1`.

## Environment variables

Backend configuration is documented in `backend/.env.example`.

At minimum, the backend can run without an AI key because deterministic fallbacks are built into the AI-enhanced features. To enable Gemini enhancement, set:

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your_key_here
```

Never commit the real `.env` file or API keys.

## API surface

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/datasets/upload` | Upload a CSV/Excel dataset |
| GET | `/api/v1/datasets` | List datasets |
| GET | `/api/v1/datasets/{id}` | Dataset detail, statistics and profiles |
| GET | `/api/v1/datasets/{id}/preview` | Preview dataset rows |
| DELETE | `/api/v1/datasets/{id}` | Delete a dataset |
| GET | `/api/v1/visualize/{id}/options` | Get available filter options |
| POST | `/api/v1/visualize/{id}/auto` | Generate filtered automatic visualizations |
| GET | `/api/v1/detective/{id}` | Run/retrieve Data Detective findings |
| POST | `/api/v1/health-score/{id}` | Compute the Health Score |
| POST | `/api/v1/executive-summary/{id}` | Generate deterministic + optional AI-enhanced summary |
| POST | `/api/v1/recommendations/{id}` | Generate deterministic + optional AI-enhanced recommendations |
| POST | `/api/v1/explain-chart/{id}` | Explain a selected chart with deterministic facts + optional AI interpretation |
| GET | `/api/v1/ai-status` | Check configured AI provider status |

## Development checks

Frontend:

```bash
npm run lint
npm run build
```

Backend dependencies are pinned in `backend/requirements.txt`. The repository contains a `backend/tests/` suite for API/service verification.

## Documentation

- [Architecture](ARCHITECTURE.md) — backend/frontend structure, data flow, AI architecture and design patterns.
- [Design Principles](DESIGN-PRINCIPLES.md) — visual and interaction design guidance used by the project.
- [Backend README](backend/README.md) — backend-specific setup and API information.
- [AI Service README](backend/app/services/ai/README.md) — provider abstraction and AI engine details.

## Current scope & roadmap

InsightIQ is currently a single-user, local-first analytics application. Authentication, multi-tenancy, hosted persistence, and collaborative workflows are not part of the current scope.

Potential future work includes:

- AI Copilot / conversational dataset analysis
- AutoML workflows
- Dataset comparison
- Report generation and export
- More advanced background/streaming AI generation
- Production-oriented persistence and multi-user support

These are roadmap items, not claims about the current implementation.

## License

MIT — suitable for portfolio and personal use.
