# InsightIQ AI Service Layer

InsightIQ separates **deterministic data analysis** from **AI interpretation**.

The deterministic services compute the facts first: statistics, data-quality findings, health scores, chart specifications, correlations, outliers, and business-rule evidence. The AI layer receives a structured representation of those facts and enhances the narrative where natural-language synthesis is useful.

## Current AI-enabled features

| Feature | Deterministic source of truth | AI role |
|---|---|---|
| Executive Summary | Dataset statistics, profiles, Data Detective findings, Health Score, column roles and business findings | Generates/refines the executive narrative, dataset title, and dataset description |
| Recommendations | Business-rule recommendation builders, priorities, evidence and chart references | Refines title, summary, explanation, expected impact and next action per recommendation |
| Chart Explain | Chart-specific statistics, trends, outliers and confidence | Adds business interpretation, anomaly framing and actionable takeaways |

The following features remain deliberately deterministic:

- Data Detective
- Business Health Score
- Automatic visualization selection
- Dataset profiling
- Filter application

This distinction is intentional: LLM output should not be the source of truth for numerical analysis.

## Architecture

```text
Feature Service
      │
      ├── deterministic analysis / shared analysis bundle
      │
      ▼
context_builder.py
      │
      │ structured JSON context
      │ (no raw row-level DataFrame)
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
      ├── JSON parsing
      ├── one repair attempt
      └── logging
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
(deterministic fields preserved + AI narrative enhancement)
```

## Provider layer

### `base.py`

Defines the `AIProvider` interface used by all providers.

### `gemini_provider.py`

Current default provider using the `google-genai` SDK.

### `openai_provider.py`

Optional OpenAI implementation. The SDK is intentionally not required by the default dependency set.

### `anthropic_provider.py`

Optional Anthropic implementation. The SDK is intentionally not required by the default dependency set.

### `provider_factory.py`

Selects the provider from `AI_PROVIDER` using a registry. Feature services do not need provider-specific branching.

## Reasoning layer

### `context_builder.py`

Converts the DataFrame and precomputed analysis into structured, JSON-safe context. Raw row-level DataFrames are not passed to the provider.

It accepts precomputed statistics, profiles, groups, insights, and Health Score data so the same deterministic analysis does not have to be recomputed by every AI feature.

### `prompt_builder.py`

Contains the shared system persona and common prompt construction. Feature-specific instructions are supplied by the calling service while the overall analytical tone remains consistent.

### `engine.py`

Central orchestration for AI calls. It handles:

1. Provider invocation.
2. A retry for eligible transient failures.
3. JSON parsing and cleanup.
4. One automatic repair attempt for malformed/truncated JSON.
5. Structured success/error results through `AIEngineResult`.
6. Logging of provider, model, latency, token estimates, retry and error information.

## Graceful fallback

AI is not allowed to destroy an otherwise valid analysis.

The feature service first builds deterministic content. If AI succeeds, the service selectively merges AI-generated narrative fields. If AI fails, the deterministic content is returned.

For example:

```text
Deterministic recommendation
        │
        ├── title
        ├── evidence
        ├── priority
        ├── confidence
        └── supporting chart
                │
                ▼
          AI enhancement
                │
                ├── title wording
                ├── summary
                ├── explanation
                ├── expected impact
                └── next action
                │
                ▼
        Final recommendation
```

The same principle is used for Executive Summary and Chart Explain.

## Performance and caching

The shared deterministic analysis is assembled in `app/services/analysis_bundle.py` and cached by dataset/filter combination.

Three bounded caches are used by the application:

- `df_cache` — parsed DataFrames.
- `result_cache` — computed endpoint results, including repeated AI-enhanced responses.
- `analysis_cache` — shared deterministic analysis bundles.

This prevents multiple dashboard endpoints from independently parsing the same file and recomputing the same Data Detective/Health Score work.

## Configuration

Configuration is loaded from `backend/.env`.

| Variable | Default | Purpose |
|---|---|---|
| `AI_PROVIDER` | `gemini` | Select `gemini`, `openai`, or `anthropic` |
| `GEMINI_API_KEY` | empty | Gemini credential |
| `GEMINI_MODEL` | `gemini-3.5-flash` | Gemini model |
| `OPENAI_API_KEY` | empty | OpenAI credential when selected |
| `OPENAI_MODEL` | `gpt-4o-mini` | OpenAI model |
| `ANTHROPIC_API_KEY` | empty | Anthropic credential when selected |
| `ANTHROPIC_MODEL` | `claude-3-5-haiku-latest` | Anthropic model |
| `AI_TEMPERATURE` | `0.4` | Sampling temperature |
| `AI_MAX_TOKENS` | `1536` | Default output-token limit |

Never commit `.env` or API keys. Use `.env.example` as the repository-safe template.

## Adding another provider

1. Implement `AIProvider` in a new provider module.
2. Add provider settings to `app/core/config.py`.
3. Register the provider in `provider_factory.py`.
4. Add its model to the engine's provider/model configuration where needed.
5. Do not change existing feature services.

The goal is that provider selection remains a configuration concern rather than being duplicated throughout the application.
