# InsightIQ Backend — FastAPI

The backend is a FastAPI service that handles dataset ingestion, profiling, deterministic analysis, visualization generation, and AI-enhanced narrative features.

## Setup

```bash
cd backend
python -m venv .venv

# Windows
.\.venv\Scripts\Activate.ps1

# macOS/Linux
source .venv/bin/activate

pip install -r requirements.txt
```

Copy `.env.example` to `.env` and configure the AI provider if AI enhancement is desired.

## Run

```bash
uvicorn app.main:app --reload --port 8000
```

- API root: `http://localhost:8000`
- Swagger/OpenAPI: `http://localhost:8000/docs`

## API endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/datasets/upload` | Upload CSV/Excel |
| GET | `/api/v1/datasets` | List datasets |
| GET | `/api/v1/datasets/{id}` | Dataset detail, statistics and profiles |
| GET | `/api/v1/datasets/{id}/preview` | Preview dataset rows |
| DELETE | `/api/v1/datasets/{id}` | Remove dataset and invalidate caches |
| GET | `/api/v1/visualize/{id}/options` | Available categorical/numeric filters |
| POST | `/api/v1/visualize/{id}/auto` | Generate automatic Plotly charts |
| GET | `/api/v1/detective/{id}` | Data Detective findings |
| POST | `/api/v1/health-score/{id}` | Business Health Score |
| POST | `/api/v1/executive-summary/{id}` | Executive summary with optional AI enhancement |
| POST | `/api/v1/recommendations/{id}` | Recommendations with optional AI enhancement |
| POST | `/api/v1/explain-chart/{id}` | Chart explanation with optional AI enhancement |
| GET | `/api/v1/ai-status` | AI provider status |

## Analysis architecture

The expensive deterministic work is shared through `app/services/analysis_bundle.py`. For a given dataset/filter combination, the bundle computes profiling, semantic column classification, Data Detective findings, Health Score, and column-role inference once and stores the result in the bounded analysis cache.

The AI features then consume structured context through the shared AI layer:

```text
Service
  ↓
Deterministic analysis bundle
  ↓
context_builder.py
  ↓
prompt_builder.py
  ↓
engine.py
  ↓
provider_factory.py
  ↓
Gemini / OpenAI / Anthropic
```

AI is an enhancement layer. The deterministic result is available even when the provider is unavailable or returns unusable output.

## Project layout

```text
backend/
├── app/
│   ├── core/                 # configuration, database, caches
│   ├── api/v1/endpoints/     # HTTP/API layer
│   ├── models/               # SQLAlchemy models
│   ├── schemas/              # Pydantic DTOs
│   ├── services/             # analysis and business logic
│   │   └── ai/               # provider abstraction + AI engine
│   └── utils/                # file I/O and profiling
├── tests/
├── storage/                  # runtime uploads; ignored by Git
└── requirements.txt
```
