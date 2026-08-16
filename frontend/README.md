# InsightIQ Frontend (Next.js 14)

Modern SaaS UI for the InsightIQ AI Data Analyst platform.

## Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS + shadcn/ui primitives
- Framer Motion for animations
- Plotly (react-plotly.js) for interactive charts
- next-themes for dark mode
- sonner for toast notifications

## Setup

```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

Open http://localhost:3000

Make sure the backend is running at `http://localhost:8000` (or set `NEXT_PUBLIC_API_URL`).

## Structure

```
frontend/
├── app/
│   ├── (marketing)/           # Landing page group
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── (app)/                 # Authenticated app group
│   │   ├── layout.tsx         # App shell with nav
│   │   ├── upload/page.tsx
│   │   └── dashboard/
│   │       ├── page.tsx       # Dataset list
│   │       └── [id]/page.tsx  # Detail view
│   ├── layout.tsx             # Root layout + ThemeProvider
│   └── globals.css            # Design tokens
├── components/
│   ├── ui/                    # shadcn primitives
│   ├── landing/               # Hero, Features, CTA, Footer
│   ├── dashboard/             # StatCard, ColumnTypes, DataPreview, Filters
│   ├── charts/                # Plotly wrapper + grid
│   └── shared/                # Nav, ThemeToggle, FileUpload
├── lib/
│   ├── api.ts                 # Backend client
│   ├── types.ts               # Shared TS types
│   └── utils.ts               # cn(), humanBytes(), formatInt()
├── tailwind.config.ts
└── next.config.mjs
```

## Adding shadcn components later

Any additional shadcn/ui component can be dropped in under `components/ui/`.
