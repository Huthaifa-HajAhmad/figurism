# Figurism — Phase 1 Implementation Plan

**Phase:** Foundation (Weeks 1–4)
**PRD Version:** 0.2.0 (Approved)
**Status:** 🟡 Awaiting Approval

---

## Goal

Stand up the full project skeleton and deliver a working end-to-end flow: **upload CSV → parse & preview → render a chart with D3.js → export as PNG**. By the end of Phase 1, a user can log in with Google, upload a CSV file, see a data preview, pick one of 5 templates, see a rendered SVG, and download a 300 DPI PNG.

---

## Proposed Project Structure

```
figurism/
├── apps/
│   ├── web/                          # Next.js 15 frontend (App Router)
│   │   ├── app/
│   │   │   ├── layout.tsx            # Root layout with providers
│   │   │   ├── page.tsx              # Landing / home page
│   │   │   ├── globals.css           # Tailwind base styles
│   │   │   ├── (auth)/
│   │   │   │   ├── login/page.tsx    # Google login page
│   │   │   │   └── callback/page.tsx # OAuth callback
│   │   │   ├── (app)/
│   │   │   │   ├── layout.tsx        # Authenticated app layout (sidebar + header)
│   │   │   │   ├── dashboard/page.tsx        # User dashboard (saved figures)
│   │   │   │   ├── upload/page.tsx           # Data upload & preview
│   │   │   │   ├── templates/page.tsx        # Template gallery
│   │   │   │   └── editor/[figureId]/page.tsx # Visual editor (Phase 2 full, Phase 1 basic)
│   │   │   └── api/
│   │   │       ├── auth/[...nextauth]/route.ts  # Auth.js handler
│   │   │       ├── upload/route.ts              # File upload endpoint
│   │   │       ├── export/route.ts              # PNG/SVG export endpoint
│   │   │       └── templates/route.ts           # Template listing
│   │   ├── components/
│   │   │   ├── ui/                   # Radix UI primitives (button, dialog, etc.)
│   │   │   ├── auth/
│   │   │   │   └── LoginButton.tsx
│   │   │   ├── upload/
│   │   │   │   ├── FileDropzone.tsx  # Drag & drop file upload
│   │   │   │   ├── PasteInput.tsx    # Copy-paste data input
│   │   │   │   ├── DataPreview.tsx   # Tabular data preview with type editing
│   │   │   │   └── ColumnTypeEditor.tsx # Per-column type selector
│   │   │   ├── pii/
│   │   │   │   ├── PiiScanner.tsx    # PII detection results UI
│   │   │   │   └── PiiReviewDialog.tsx # Review & confirm PII stripping
│   │   │   ├── templates/
│   │   │   │   ├── TemplateCard.tsx   # Gallery card with preview thumbnail
│   │   │   │   └── TemplateGallery.tsx # Grid of template cards
│   │   │   └── charts/
│   │   │       ├── ChartRenderer.tsx  # Wrapper: selects D3 renderer by template ID
│   │   │       ├── SvgCanvas.tsx      # SVG container with zoom/pan
│   │   │       └── renderers/
│   │   │           ├── BarChart.tsx
│   │   │           ├── ScatterPlot.tsx
│   │   │           ├── LineChart.tsx
│   │   │           ├── BoxPlot.tsx
│   │   │           └── Heatmap.tsx
│   │   ├── lib/
│   │   │   ├── auth.ts               # Auth.js configuration
│   │   │   ├── parser/
│   │   │   │   ├── csv-parser.ts     # Papa Parse wrapper
│   │   │   │   ├── column-inference.ts # Column type inference logic
│   │   │   │   └── types.ts          # ParsedData, ColumnType, etc.
│   │   │   ├── pii/
│   │   │   │   ├── detector.ts       # PII detection engine (regex + heuristics)
│   │   │   │   ├── stripper.ts       # PII replacement logic
│   │   │   │   ├── patterns.ts       # Regex patterns for PII types
│   │   │   │   └── types.ts          # PiiMatch, PiiType, etc.
│   │   │   ├── templates/
│   │   │   │   ├── registry.ts       # Template registry (loads & indexes templates)
│   │   │   │   ├── schema.ts         # Zod schema for template config validation
│   │   │   │   └── loader.ts         # JSON template file loader
│   │   │   └── export/
│   │   │       └── png-exporter.ts   # Client-side SVG → PNG (canvas-based)
│   │   ├── stores/
│   │   │   ├── data-store.ts         # Zustand: parsed data, columns, types
│   │   │   ├── template-store.ts     # Zustand: selected template, config
│   │   │   └── editor-store.ts       # Zustand: editor state (colors, fonts, etc.)
│   │   ├── types/
│   │   │   ├── template.ts           # Template config TypeScript types
│   │   │   ├── data.ts               # Data model types
│   │   │   └── chart.ts              # Chart rendering types
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   └── api/                          # Python FastAPI backend
│       ├── app/
│       │   ├── main.py               # FastAPI app entry point
│       │   ├── config.py             # Environment config
│       │   ├── routers/
│       │   │   ├── analysis.py       # Data analysis endpoints
│       │   │   └── export.py         # Server-side export (SVG → PNG/PDF)
│       │   ├── services/
│       │   │   ├── data_profiler.py  # Statistical profiling service
│       │   │   ├── column_inference.py # Server-side column type inference
│       │   │   ├── pii_verifier.py   # Server-side PII verification (safety net)
│       │   │   └── export_service.py # SVG → PNG/PDF conversion
│       │   ├── models/
│       │   │   ├── data_profile.py   # Pydantic models for data profiles
│       │   │   └── analysis.py       # Pydantic models for analysis results
│       │   └── utils/
│       │       └── genomic_ids.py    # Gene symbol / rsID detection
│       ├── tests/
│       │   ├── test_data_profiler.py
│       │   ├── test_column_inference.py
│       │   └── test_pii_verifier.py
│       ├── requirements.txt
│       ├── pyproject.toml
│       └── Dockerfile
│
├── templates/                        # Template JSON configuration files
│   ├── universal/
│   │   ├── bar-chart.json
│   │   ├── scatter-plot.json
│   │   ├── line-chart.json
│   │   └── box-plot.json
│   └── biomedical/
│       └── heatmap.json
│
├── sample-data/                      # Built-in sample datasets
│   ├── deseq2-output.csv             # Differential expression example
│   ├── gwas-summary.csv              # GWAS summary stats example
│   └── patient-demographics.csv      # Table 1 example (synthetic, no real PII)
│
├── prisma/
│   └── schema.prisma                 # Database schema
│
├── turbo.json                        # Turborepo pipeline config
├── package.json                      # Monorepo root package.json
├── pnpm-workspace.yaml               # pnpm workspace config
├── .env.example                      # Environment variable template
├── docker-compose.yml                # Local dev: PostgreSQL + Redis
├── README.md
└── PRD.md                            # Product Requirements Document
```

---

## Proposed Changes

### 1. Monorepo Scaffolding

#### [NEW] Root configuration files

- `package.json` — pnpm workspace root with shared dev scripts (`dev`, `build`, `lint`, `test`)
- `pnpm-workspace.yaml` — declares `apps/*` and `packages/*` as workspace members
- `turbo.json` — defines Turborepo pipeline (build depends on ^build, dev runs in parallel)
- `.env.example` — template for `DATABASE_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXTAUTH_SECRET`, `FASTAPI_URL`
- `docker-compose.yml` — PostgreSQL 16 + Redis 7 for local development
- `.gitignore`, `.prettierrc`, `.eslintrc`
- `README.md` — project overview, setup instructions, architecture diagram

#### [NEW] `apps/web/` — Next.js 15 app

- Scaffold with `create-next-app` (App Router, TypeScript, Tailwind CSS, ESLint)
- Install dependencies: `next-auth`, `@radix-ui/react-*`, `zustand`, `papaparse`, `d3`, `zod`, `prisma`, `@prisma/client`
- Configure `next.config.ts` with API proxy to FastAPI backend

#### [NEW] `apps/api/` — FastAPI backend

- `pyproject.toml` with dependencies: `fastapi`, `uvicorn`, `pandas`, `numpy`, `scipy`, `python-multipart`, `cairosvg` (for SVG→PNG), `pydantic`
- `Dockerfile` for containerized deployment
- `app/main.py` with CORS middleware configured for Next.js origin

---

### 2. Database Schema

#### [NEW] [schema.prisma](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/prisma/schema.prisma)

```prisma
model User {
  id            String    @id @default(cuid())
  email         String    @unique
  name          String?
  image         String?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  figures       Figure[]
  tier          Tier      @default(FREE)
}

enum Tier {
  FREE
  PRO
  INSTITUTIONAL
}

model Figure {
  id            String    @id @default(cuid())
  title         String    @default("Untitled Figure")
  templateId    String
  dataSnapshot  Json      // Stored parsed data (PII-stripped)
  editorState   Json      // Colors, fonts, axes, annotations, etc.
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  userId        String
  user          User      @relation(fields: [userId], references: [id])
}
```

---

### 3. Authentication (Google OAuth)

#### [NEW] [auth.ts](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/lib/auth.ts)

- Configure Auth.js with Google provider
- Prisma adapter for user persistence
- Session strategy: JWT (stateless, simpler)
- Callbacks: redirect to `/dashboard` after login

#### [NEW] [login/page.tsx](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/app/(auth)/login/page.tsx)

- Clean login page with "Sign in with Google" button
- Figurism branding and tagline

#### [NEW] [LoginButton.tsx](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/components/auth/LoginButton.tsx)

- Reusable Google sign-in button component

---

### 4. Client-Side Data Parsing

#### [NEW] [csv-parser.ts](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/lib/parser/csv-parser.ts)

- Wraps Papa Parse for CSV/TSV parsing
- Streaming mode for large files (>10MB)
- Auto-detects delimiter (comma, tab, semicolon)
- Returns `ParsedData` type: `{ headers: string[], rows: any[][], rowCount: number }`

#### [NEW] [column-inference.ts](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/lib/parser/column-inference.ts)

- Infers column type from sample values (first 100 rows):
  - `numerical` — all values parseable as float/int
  - `categorical` — string values with <20 unique values (relative to row count)
  - `text` — string values with high cardinality
  - `date` — parseable as date/time
  - `genomic_id` — matches gene symbol patterns (HGNC), rsID patterns, chromosome coordinates
  - `boolean` — true/false, yes/no, 0/1
- Returns `ColumnProfile[]` with `{ name, inferredType, uniqueCount, nullCount, sampleValues }`

#### [NEW] [types.ts](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/lib/parser/types.ts)

- `ColumnType` enum
- `ParsedData`, `ColumnProfile`, `DataSummary` interfaces

---

### 5. Client-Side PII Detection & Stripping

#### [NEW] [patterns.ts](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/lib/pii/patterns.ts)

- Regex patterns for: email, phone (international), SSN, date of birth, medical record number patterns
- Column name heuristics: mapping of common PII column names to PII types (e.g., `patient_name` → `NAME`, `dob` → `DATE_OF_BIRTH`)

#### [NEW] [detector.ts](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/lib/pii/detector.ts)

- `detectPii(data: ParsedData): PiiScanResult`
- Scans column names first (fast heuristic pass)
- Then scans cell values (regex pattern matching on sample rows)
- Returns `PiiScanResult`: list of `PiiMatch` objects with `{ columnIndex, columnName, piiType, confidence, sampleMatches }`

#### [NEW] [stripper.ts](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/lib/pii/stripper.ts)

- `stripPii(data: ParsedData, matches: PiiMatch[]): StrippedData`
- Replacement strategies per PII type (as defined in PRD §8.3):
  - Names → `PATIENT_001`, `PATIENT_002`
  - DOB → calculated age
  - MRN → `ID_001`, `ID_002`
  - Email/phone/SSN → removed (empty string)

#### [NEW] PII UI components

- `PiiScanner.tsx` — displays scan results with confidence levels
- `PiiReviewDialog.tsx` — modal for reviewing and confirming stripping actions

---

### 6. Data Preview UI

#### [NEW] [upload/page.tsx](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/app/(app)/upload/page.tsx)

- Full upload flow page:
  1. File dropzone OR paste area
  2. Parsing progress indicator
  3. PII scan results (if PII detected)
  4. Data preview table with column type editors
  5. "Continue to Templates" button

#### [NEW] [FileDropzone.tsx](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/components/upload/FileDropzone.tsx)

- Drag-and-drop zone accepting `.csv`, `.tsv` files
- File size limit display (50MB max for v1)
- Visual feedback on drag-over

#### [NEW] [DataPreview.tsx](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/components/upload/DataPreview.tsx)

- Scrollable table showing first 50 rows
- Column headers with inferred type badges
- Click header to edit column type via `ColumnTypeEditor`

#### [NEW] [ColumnTypeEditor.tsx](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/components/upload/ColumnTypeEditor.tsx)

- Dropdown selector for column type override
- Shows inference confidence ("Detected as: numerical (98%)")

---

### 7. Template System

#### [NEW] [schema.ts](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/lib/templates/schema.ts)

- Zod schema matching the template JSON structure from PRD §7.3
- Validates: `id`, `name`, `category`, `tags`, `dataRequirements`, `detectionRules`, `defaultStyles`, `journalPresets`, `renderer`, `renderModule`

#### [NEW] [registry.ts](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/lib/templates/registry.ts)

- `TemplateRegistry` class:
  - `loadAll()` — loads and validates all template JSON files
  - `getById(id)` — returns template config by ID
  - `getByCategory(category)` — filters by category
  - `search(query)` — search by name, tags, description
  - `getCompatible(dataProfile)` — returns templates compatible with the given data profile

#### [NEW] Template JSON files (5 foundational templates)

- `templates/universal/bar-chart.json`
- `templates/universal/scatter-plot.json`
- `templates/universal/line-chart.json`
- `templates/universal/box-plot.json`
- `templates/biomedical/heatmap.json`

Each follows the schema from PRD §7.3 with genomics journal presets (AJHG, AJMG, GIM, Nature Genetics).

---

### 8. D3.js Chart Renderers (5 Foundational Templates)

#### [NEW] [ChartRenderer.tsx](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/components/charts/ChartRenderer.tsx)

- Dispatcher component: reads `templateId` from store, renders the matching D3 renderer
- Passes `data`, `config`, and `dimensions` props

#### [NEW] [SvgCanvas.tsx](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/components/charts/SvgCanvas.tsx)

- SVG container with configurable dimensions
- Basic zoom/pan support (optional for Phase 1)
- Exposes ref for export (serialize SVG to string)

#### [NEW] Chart renderer components

Each renderer follows a consistent pattern:
- Accepts `data: ParsedData`, `config: TemplateConfig`, `dimensions: { width, height }`
- Uses D3.js for SVG rendering via `useEffect` + `useRef`
- Renders axes, labels, title, legend based on config
- Publication-quality defaults (proper margins, tick formatting, font sizing)

| Renderer | File | Key D3 Features |
|---|---|---|
| **Bar Chart** | `renderers/BarChart.tsx` | `scaleBand`, `scaleLinear`, grouped/stacked variant toggle |
| **Scatter Plot** | `renderers/ScatterPlot.tsx` | `scaleLinear` both axes, optional color scale, point sizing |
| **Line Chart** | `renderers/LineChart.tsx` | `line` generator, `curveMonotoneX`, multi-series support |
| **Box Plot** | `renderers/BoxPlot.tsx` | Custom box/whisker calculation (Q1, Q3, IQR, outliers) |
| **Heatmap** | `renderers/Heatmap.tsx` | `scaleSequential` color scale, cell grid, optional dendrograms (Phase 2) |

---

### 9. PNG Export Pipeline

#### [NEW] [png-exporter.ts](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/lib/export/png-exporter.ts)

- **Client-side quick export:** Serialize SVG → draw to `<canvas>` at target DPI → `canvas.toBlob()` → download
- Supports configurable DPI (150 for free tier, 300 for pro)
- Handles font embedding (inline styles in SVG before canvas rendering)

#### [NEW] [export/route.ts](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/web/app/api/export/route.ts)

- **Server-side high-quality export:** Receives SVG string → forwards to FastAPI → returns PNG buffer
- Used for high-fidelity exports where client-side canvas rendering may have font/rendering issues

#### [NEW] [export_service.py](file:///c:/Users/HSA19/Documents/antigravity/lucid-turing/apps/api/app/services/export_service.py)

- Receives SVG string + target format + DPI
- Uses `cairosvg` for SVG → PNG conversion at specified DPI
- Returns PNG bytes

---

### 10. Built-in Sample Datasets

#### [NEW] Sample CSV files

| File | Description | Columns | Rows |
|---|---|---|---|
| `deseq2-output.csv` | Synthetic differential expression results | `gene_symbol`, `baseMean`, `log2FoldChange`, `lfcSE`, `stat`, `pvalue`, `padj` | ~500 |
| `gwas-summary.csv` | Synthetic GWAS summary statistics | `rsid`, `chromosome`, `position`, `effect_allele`, `other_allele`, `beta`, `se`, `pvalue` | ~1000 |
| `patient-demographics.csv` | Synthetic patient demographics table | `patient_id`, `age`, `sex`, `ethnicity`, `diagnosis`, `variant_class`, `inheritance` | ~100 |

> [!NOTE]
> All sample datasets are fully synthetic — no real patient data. They are designed to demonstrate template capabilities and trigger the correct AI recommendations.

---

## Dependencies

### Frontend (`apps/web/package.json`)

```json
{
  "dependencies": {
    "next": "^15.0.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "next-auth": "^5.0.0",
    "@auth/prisma-adapter": "^2.0.0",
    "@prisma/client": "^6.0.0",
    "@radix-ui/react-dialog": "^1.1.0",
    "@radix-ui/react-dropdown-menu": "^2.1.0",
    "@radix-ui/react-select": "^2.1.0",
    "@radix-ui/react-tooltip": "^1.1.0",
    "@radix-ui/react-tabs": "^1.1.0",
    "zustand": "^5.0.0",
    "d3": "^7.9.0",
    "papaparse": "^5.4.0",
    "zod": "^3.23.0",
    "tailwindcss": "^4.0.0",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.0",
    "lucide-react": "^0.400.0"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "@types/d3": "^7.4.0",
    "@types/papaparse": "^5.3.0",
    "prisma": "^6.0.0",
    "vitest": "^2.0.0",
    "@testing-library/react": "^16.0.0",
    "eslint": "^9.0.0"
  }
}
```

### Backend (`apps/api/requirements.txt`)

```
fastapi>=0.115.0
uvicorn>=0.30.0
pandas>=2.2.0
numpy>=2.0.0
scipy>=1.14.0
python-multipart>=0.0.9
cairosvg>=2.7.0
pydantic>=2.9.0
python-dotenv>=1.0.0
pytest>=8.3.0
httpx>=0.27.0
```

---

## Execution Order

> [!IMPORTANT]
> Steps are ordered by dependency. Each step must be verified before proceeding to the next.

| Step | Task | Depends On | Estimated Effort |
|---|---|---|---|
| **1** | Monorepo scaffolding (Turborepo + pnpm + Docker) | — | 2–3 hours |
| **2** | Database schema + Prisma setup | Step 1 | 1–2 hours |
| **3** | Google OAuth authentication | Steps 1, 2 | 2–3 hours |
| **4** | CSV/TSV parser + column inference | Step 1 | 3–4 hours |
| **5** | PII detection & stripping module | Step 4 | 4–5 hours |
| **6** | Data preview UI (upload page) | Steps 3, 4, 5 | 4–5 hours |
| **7** | Template schema + registry + 5 JSON configs | Step 1 | 3–4 hours |
| **8** | D3.js chart renderers (5 templates) | Steps 4, 7 | 8–10 hours |
| **9** | PNG export pipeline | Step 8 | 3–4 hours |
| **10** | Built-in sample datasets | Steps 4, 8 | 2–3 hours |

**Total estimated effort:** ~35–45 hours of implementation

---

## Verification Plan

### Automated Tests

```bash
# Frontend unit tests (Vitest)
cd apps/web && pnpm test

# Tests to write:
# - csv-parser.test.ts: parse CSV, TSV, auto-detect delimiter, handle malformed data
# - column-inference.test.ts: infer numerical, categorical, text, date, genomic_id, boolean
# - detector.test.ts: detect email, phone, SSN, DOB, MRN, name columns
# - stripper.test.ts: verify replacement strategies (names → PATIENT_001, DOB → age, etc.)
# - schema.test.ts: validate template JSON against Zod schema
# - registry.test.ts: load templates, filter by category, search

# Backend unit tests (pytest)
cd apps/api && pytest

# Tests to write:
# - test_data_profiler.py: summary stats, distribution detection
# - test_column_inference.py: server-side type inference matches client-side
# - test_pii_verifier.py: secondary PII scan catches missed identifiers
# - test_export_service.py: SVG → PNG conversion at 300 DPI, correct dimensions
```

### Manual Verification

- [ ] Google login flow works end-to-end (login → redirect → dashboard → logout)
- [ ] Upload a CSV → see parsed data preview with correct column types
- [ ] Upload a CSV with PII columns → PII scanner flags them, stripping works
- [ ] Select a template → D3.js renders the chart with uploaded data
- [ ] Export as PNG → downloaded file is 300 DPI with correct dimensions
- [ ] Load built-in sample dataset → same flow works without uploading
- [ ] PostgreSQL stores user account after first login
- [ ] App runs with `docker-compose up` (PostgreSQL + Redis) + `pnpm dev`

---

## Open Considerations

> [!NOTE]
> These are implementation-level decisions I'll resolve during development. They don't require user input but are documented for transparency.

1. **D3.js rendering approach:** Will use `useRef` + `useEffect` pattern (imperative D3 inside React) rather than declarative React-D3 hybrid, for maximum rendering control. This is the standard approach for publication-quality SVG output.

2. **Template JSON location:** Templates will be bundled as static JSON files in the `templates/` directory and loaded at build time via Next.js. This avoids a database dependency for templates in v1.

3. **Font embedding for PNG export:** SVG text elements need inline font data for accurate canvas rendering. Will use a font-inlining step before canvas export. Server-side CairoSVG handles this more reliably — client-side is a fallback.

4. **Sample data generation:** Will use Python scripts to generate realistic synthetic datasets with known statistical properties (e.g., the DESeq2 sample will have a clear set of differentially expressed genes to demonstrate the volcano plot well).
