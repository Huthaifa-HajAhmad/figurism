# Figurism — Product Requirements Document (PRD)

**Version:** 0.3.0 (Draft — Revised)
**Date:** 2026-11-23
**Author:** Product & Engineering
**Status:** 🟡 Awaiting Review

> [!NOTE]
> **Changelog v0.3.0:** Added §9.4 — publication QA gate, frozen paper-wide palette, and three-artifact delivery model. Replaced paid tiers and billing with a non-commercial access model (§10). Numeric defaults are generic fallbacks; journal presets remain authoritative.
>
> **Changelog v0.2.0:** Added Full AI Analysis Mode with PII stripping (§8.3), One-Click Preview system (§8.4), genomics-specific journal presets, simplified auth to Google login, confirmed hybrid data processing, resolved all open questions.

---

## 1. Executive Summary

**Figurism** is a web-based platform that transforms raw research data into publication-ready figures, charts, tables, and schemas. It combines a curated template gallery with an AI-powered recommendation engine to help researchers — particularly in biomedical and life sciences — discover the *right* visualization for their data and export it in journal-compliant formats.

The core insight: researchers default to familiar chart types (bar, line, scatter) not because they're optimal, but because they're *known*. Figurism bridges the gap between "I have data" and "I have the best visualization for this data, styled for my target journal."

### What Makes Figurism Different

| Existing Tools | Gap | Figurism |
|---|---|---|
| GraphPad Prism | Limited template variety, no AI recommendations | 38+ curated templates + AI-powered suggestions |
| BioRender | Drawing tool, not data-driven | Data-in → figure-out pipeline |
| Tableau / Power BI | Business-oriented, not publication-ready | Journal-specific presets (AJHG, Nature Genetics, etc.) |
| Seaborn / ggplot2 | Requires programming | Zero-code visual editor |
| Julius AI / ChatGPT | Generic, no curated templates | Domain-specialized template gallery with one-click preview |

---

## 2. Problem Statement

### The Pain

1. **Visualization literacy gap:** Researchers know 5–10 chart types but there are 40+ that could better represent their data. A volcano plot tells a different story than a bar chart, but many researchers don't know it exists or how to create one.

2. **Publication formatting is tedious:** Every journal has different requirements for font size, DPI, color space, figure dimensions, and file format. Researchers spend hours reformatting figures for each submission.

3. **Tool fragmentation:** Researchers bounce between Excel, R, Python, Illustrator, and PowerPoint to go from data → figure → presentation. Each handoff loses fidelity and costs time.

4. **Genomics-specific gap:** Rare disease researchers need specialized visualizations (variant frequency plots, pedigree charts, pathway enrichment diagrams) that general tools don't offer as first-class features.

5. **AI analysis gap:** Researchers often don't know what their data is *trying to say*. Existing tools show data but don't advise on interpretation or suggest which patterns are most meaningful.

### The Opportunity

A unified platform that:
- **Analyzes** data with AI to surface patterns and suggest interpretations
- **Recommends** the best visualization type for any given dataset
- **Previews** suggestions instantly with one-click visual previews
- **Renders** it with publication-quality precision
- **Exports** it in the exact format a target journal requires
- **Specializes** in the biomedical and genomics domain

---

## 3. Target Users & Personas

### Primary Persona: Dr. Sara — Clinical Genomics Researcher

- **Role:** Postdoctoral researcher in a rare disease genomics lab
- **Technical skill:** Intermediate — comfortable with Excel, basic R/Python, but not a programmer
- **Pain points:**
  - Spends 2–3 hours per figure reformatting for journal submission
  - Knows bar charts and heatmaps, but her PI keeps asking for "better" visualizations
  - Works with sensitive patient variant data — cannot upload raw genomic data to cloud services
  - Needs figures for manuscripts, conference posters, and grant applications
- **Goal:** Generate 5–8 publication-ready figures per manuscript in under 30 minutes total

### Secondary Persona: Prof. Khalid — Senior PI / Lab Director

- **Role:** Principal Investigator overseeing 5 postdocs and 3 PhD students
- **Technical skill:** Low — delegates figure creation but reviews and requests changes
- **Pain points:**
  - Frequently requests figure revisions ("make this a violin plot instead," "use the AJHG color palette")
  - Wants consistent visual style across all lab publications
  - Needs to quickly generate figures for grant applications on tight deadlines
- **Goal:** Lab-wide consistency, faster review cycles, and a professional visual identity

### Tertiary Persona: Amina — Bioinformatics PhD Student

- **Role:** Computational biology student who writes Python daily
- **Technical skill:** Advanced — uses matplotlib/seaborn, but wants better defaults
- **Pain points:**
  - Spends too long tweaking matplotlib settings for publication quality
  - Wants to explore visualization types she hasn't used before
  - Would love a Python package that integrates into her Jupyter workflow
- **Goal:** `figurism.plot(df, template="volcano", journal="ajhg")` — one-liner publication figures

---

## 4. Product Vision & Goals

### Vision Statement

> **Figurism makes every researcher a data visualization expert** — by analyzing data, recommending the right figure, rendering it beautifully, and formatting it for any journal, all without writing a line of code.

### Core Principle: Recognize and Suggest

> **Figurism recognizes what the data is and suggests the next good step. The user decides.**

This holds for every step: reading the table, choosing the figure, the statistical test, the settings, the texts and the paper.
A new feature should answer the question "What can the app recognize here, and what can it suggest?"

1. **Look at the data, not only at the names.** The values, the size of the groups and repeated subjects say more than a column name.
2. **Give the reason.** A suggestion names the facts of the table that led to it, and says what the app cannot know, such as how the study was designed.
3. **The user decides.** One click accepts a suggestion, and undo takes it back. The app never changes data, or what a figure claims, without the user.
4. **Rather silent than wrong.** When the facts do not fit one answer, the app asks a short question or suggests nothing.
5. **Private and testable.** Suggestions come from fixed rules in the browser. Each rule has tests with example tables. An AI service stays a separate decision (§8.3).

**Statistical tests** need special care. The app suggests a test from the kind of question, the number of groups, the repeated subjects and
the values, and it does so *before* it shows a p-value. It never compares the p-values of several tests, and never suggests a test
because its result is smaller: that would create false discoveries.

### Goals (v1 — MVP)

| # | Goal | Success Metric |
|---|---|---|
| G1 | Researchers can upload data and get figure recommendations | ≥3 AI recommendations per upload with >70% relevance rating |
| G2 | 30–40 publication-ready templates available | Template gallery covers all categories defined in §6 |
| G3 | Export in journal-compliant formats | SVG, PNG (300 DPI), PDF export working. TIFF in v1.1 |
| G4 | Full visual customization without code | Users can modify all visual properties via GUI |
| G5 | Journal-specific presets for genomics | ≥5 genomics journal presets (AJHG, AJMG, GIM, Nature Genetics, etc.) |
| G6 | Data privacy by design | PII stripped client-side before data leaves browser; metadata-only mode as default |
| G7 | Full AI analysis mode | AI can analyze PII-stripped data for patterns, trends, and interpretation advice |
| G8 | One-click preview | Users can instantly preview any recommendation before committing |

### Non-Goals (v1)

- Python/R package (v2)
- Direct genomic database API connections — ClinVar, gnomAD, OMIM (v1.1+)
- Real-time collaboration / multi-user editing (v2+)
- Interactive HTML export (v1.1)
- PowerPoint export (v1.1)
- TIFF export (v1.1)
- Community-contributed template marketplace (v2+)
- User-created custom template configurations (v2)

---

## 5. User Journey

### Happy Path: Data → Analyze → Preview → Customize → Export

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  1. UPLOAD   │────▶│  2. ANALYZE &    │────▶│  3. ONE-CLICK   │
│  CSV / Excel │     │  RECOMMEND       │     │  PREVIEW        │
│  / Paste     │     │  (Rules + AI)    │     │  (Instant visual│
│              │     │  + Full AI       │     │   of each option│
│              │     │    Analysis Mode │     │   with your data│
└─────────────┘     └──────────────────┘     └────────┬────────┘
                                                       │
                                                       ▼
                    ┌──────────────────┐     ┌─────────────────┐
                    │  5. EXPORT       │◀────│  4. CUSTOMIZE   │
                    │  SVG / PDF / PNG │     │  Visual editor  │
                    │  + Journal preset│     │  + Journal      │
                    │                  │     │    presets       │
                    └──────────────────┘     └─────────────────┘
```

### Detailed Steps

**Step 1 — Data Upload**
- User uploads a CSV/TSV/Excel file, or pastes tabular data directly
- **Client-side PII detection** scans for potential identifiers (patient names, DOBs, MRNs, email addresses)
- If PII is detected, user is prompted to review and confirm stripping/replacement
- System parses the data, infers column types (categorical, numerical, date/time, genomic identifier)
- User sees a data preview with editable column type assignments

**Step 2 — Analysis & Recommendation (Two Modes)**
- **Quick Mode (metadata only):** Rule engine + AI recommendations based on column names, types, and summary stats. Default mode — fastest, most private.
- **Full AI Analysis Mode:** PII-stripped data is sent to the AI for deeper pattern analysis, trend detection, and interpretation advice (see §8.3 for details).
- AI returns ranked recommendations with natural-language explanations

**Step 3 — One-Click Preview**
- Each AI recommendation displays as a card with a **live preview thumbnail** rendered with the user's actual data
- User clicks any card to see a **full-size preview** instantly — no configuration needed
- Browse gallery button available for exploring all templates with live data previews
- User selects the template they want to customize further

**Step 4 — Customization**
- Data auto-maps to template axes/slots (with manual override)
- Visual editor sidebar:
  - **Colors:** palette picker, colorblind-safe palettes (offered as option), custom hex
  - **Typography:** font family, sizes, bold/italic
  - **Layout:** axis labels, title, legend position, figure dimensions
  - **Annotations:** add arrows, text labels, highlight regions
  - **Journal presets:** one-click formatting for specific genomics journals
- Live preview updates in real time

**Step 5 — Export**
- Choose format: SVG, PDF, PNG (300+ DPI)
- Choose journal preset (auto-adjusts DPI, dimensions, fonts)
- Download file
- Option to save to workspace for future editing

---

## 6. Template Catalog (v1)

### 6.1 Universal Charts (~12 templates)

| # | Template | Best For |
|---|---|---|
| 1 | Bar Chart (vertical/horizontal) | Comparing categories |
| 2 | Grouped Bar Chart | Multi-group comparisons |
| 3 | Stacked Bar Chart | Part-to-whole across categories |
| 4 | Line Chart | Trends over time/sequence |
| 5 | Multi-line Chart | Comparing trends across groups |
| 6 | Scatter Plot | Correlation between two variables |
| 7 | Bubble Chart | Three-variable relationships |
| 8 | Pie / Donut Chart | Proportional composition |
| 9 | Box Plot | Distribution summary with quartiles |
| 10 | Violin Plot | Distribution shape comparison |
| 11 | Histogram | Frequency distribution |
| 12 | Area Chart | Cumulative trends |

### 6.2 Biomedical & Statistical (~10 templates)

| # | Template | Best For |
|---|---|---|
| 13 | Heatmap | Expression matrices, correlation matrices |
| 14 | Clustered Heatmap | Hierarchical grouping of samples/genes |
| 15 | Volcano Plot | Differential expression (fold-change vs. significance) |
| 16 | Kaplan-Meier Survival Curve | Time-to-event analysis |
| 17 | Forest Plot | Meta-analysis, odds/hazard ratios |
| 18 | ROC Curve | Diagnostic test performance |
| 19 | Bland-Altman Plot | Method agreement comparison |
| 20 | Waterfall Plot | Tumor response, ranked changes |
| 21 | Funnel Plot | Publication bias in meta-analyses |
| 22 | Raincloud Plot | Distribution + raw data + box plot combined |

### 6.3 Genomics-Specific (~8 templates)

| # | Template | Best For |
|---|---|---|
| 23 | Manhattan Plot | GWAS significance across chromosomes |
| 24 | Circos / Chord Diagram | Genomic rearrangements, interactions |
| 25 | Lollipop / Mutation Plot | Variant positions along a protein/gene |
| 26 | Variant Frequency Bar Plot | Allele frequencies across populations |
| 27 | Pathway Enrichment Dot Plot | GO/KEGG enrichment results |
| 28 | Gene Expression Heatmap (annotated) | Expression with clinical annotations |
| 29 | PCA / UMAP Scatter | Dimensionality reduction of samples |
| 30 | Oncoprint | Mutation landscape across patients |

### 6.4 Styled Tables (~5 templates)

| # | Template | Best For |
|---|---|---|
| 31 | Patient Demographics Table | Baseline characteristics (Table 1) |
| 32 | Summary Statistics Table | Descriptive stats with p-values |
| 33 | Comparison Table | Side-by-side feature/method comparison |
| 34 | Variant Annotation Table | Genomic variant details with classification |
| 35 | Results Summary Table | Key findings with confidence intervals |

### 6.5 Composite & Advanced (~3 templates)

| # | Template | Best For |
|---|---|---|
| 36 | Multi-panel Figure | Combining 2–4 sub-figures with shared labels (e.g., A/B/C/D) |
| 37 | Venn / UpSet Plot | Set intersections (gene lists, patient groups) |
| 38 | Sankey / Alluvial Diagram | Flow between categories (e.g., diagnosis → treatment → outcome) |

> [!NOTE]
> Templates are extensible. The architecture supports adding new templates post-launch without code changes — each template is a JSON configuration file defining data mappings, default styles, and rendering instructions.

---

## 7. Architecture Overview

### 7.1 System Architecture

> [!NOTE]
> **Decision, December 2026:** there is no Python service and no Redis. The browser does the parsing, statistics and
> exports. Next.js routes only handle sign-in and saved figures. A saved figure of a signed-in user includes its data.
> AI features wait until there is clear user consent and a personal-data check on the server.
> Parts of this section that mention FastAPI, Redis, S3 or an LLM describe the older plan.

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                         │
│  ┌────────────┐  ┌──────────────┐  ┌────────────────────────┐  │
│  │ Data Upload │  │ Template     │  │ Visual Editor          │  │
│  │ & PII Strip │  │ Gallery      │  │ (D3.js SVG rendering)  │  │
│  └─────┬──────┘  └──────┬───────┘  └────────────┬───────────┘  │
│        │                │                        │              │
│  ┌─────┴────────────────┴────────────────────────┴───────────┐  │
│  │  ┌─────────────────────────────────────────────────────┐  │  │
│  │  │  CLIENT-SIDE PROCESSING LAYER                       │  │  │
│  │  │  • CSV/TSV parsing (Papa Parse)                     │  │  │
│  │  │  • PII detection & stripping (regex + heuristics)   │  │  │
│  │  │  • Data preview & column type editing               │  │  │
│  │  │  • One-click preview rendering (D3.js thumbnails)   │  │  │
│  │  └─────────────────────────────────────────────────────┘  │  │
│  │              Next.js App Shell (React + TypeScript)        │  │
│  └─────────────────────────┬─────────────────────────────────┘  │
│                             │                                    │
└─────────────────────────────┼────────────────────────────────────┘
                              │ REST API (PII-stripped data only)
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     BACKEND (Server)                             │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              Next.js API Routes (Node.js)                 │   │
│  │  • Auth (Google login via Auth.js)                       │   │
│  │  • File upload handling                                   │   │
│  │  • Template serving                                       │   │
│  │  • Export pipeline (SVG → PDF/PNG/TIFF conversion)        │   │
│  └──────────────────────────┬────────────────────────────────┘   │
│                              │ Internal API                      │
│  ┌──────────────────────────▼────────────────────────────────┐   │
│  │           Python Microservice (FastAPI)                    │   │
│  │  • Statistical profiling (summary stats, distributions)   │   │
│  │  • Rule-based template classification engine              │   │
│  │  • AI orchestration layer (LLM API calls)                 │   │
│  │  • Full AI Analysis Mode (PII-stripped data analysis)     │   │
│  │  • Genomic identifier detection (gene symbols, rsIDs)     │   │
│  │  • Server-side PII verification (secondary check)         │   │
│  └──────────────────────────┬────────────────────────────────┘   │
│                              │                                   │
│  ┌──────────────────────────▼────────────────────────────────┐   │
│  │                    Data Stores                             │   │
│  │  • PostgreSQL — user accounts, workspaces, saved figures  │   │
│  │  • Redis — session cache, rate limiting, AI cache         │   │
│  │  • S3-compatible — file uploads, exported figures         │   │
│  └───────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐   │
│  │              External Services                             │   │
│  │  • LLM API (OpenAI / Anthropic) — recommendations & AI   │   │
│  │  • Google OAuth (Auth.js)                                 │   │
│  │  • Optional BYO LLM key / self-hosted model endpoint       │   │
│  └───────────────────────────────────────────────────────────┘   │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

### 7.2 Data Flow & Privacy Architecture

The system operates in **two modes** with a layered privacy architecture:

```
                         USER UPLOADS RAW DATA
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                    CLIENT-SIDE (Browser)                         │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  LAYER 1: PII DETECTION & STRIPPING                       │  │
│  │                                                           │  │
│  │  Scan all cells for:                                      │  │
│  │  • Patient names → replaced with PATIENT_001, PATIENT_002 │  │
│  │  • Dates of birth → replaced with AGE or age range        │  │
│  │  • Medical record numbers → replaced with ID_001, ID_002  │  │
│  │  • Email addresses → removed                              │  │
│  │  • Phone numbers → removed                                │  │
│  │  • Addresses → removed                                    │  │
│  │  • SSN / national IDs → removed                           │  │
│  │                                                           │  │
│  │  User reviews flagged items before proceeding              │  │
│  │  User confirms: "Strip & Continue" or "Skip Analysis"     │  │
│  └───────────────────────────┬───────────────────────────────┘  │
│                               │                                  │
│  ┌───────────────────────────▼───────────────────────────────┐  │
│  │  LAYER 2: DATA PROFILING (client-side)                     │  │
│  │                                                           │  │
│  │  • Column type inference                                  │  │
│  │  • Summary statistics (mean, median, range, unique count) │  │
│  │  • Distribution shape detection                            │  │
│  │  • Genomic identifier detection                            │  │
│  └───────────────────────────┬───────────────────────────────┘  │
│                               │                                  │
└───────────────────────────────┼──────────────────────────────────┘
                                │
                 ┌──────────────┴──────────────┐
                 │                             │
          QUICK MODE                    FULL AI ANALYSIS
          (Default)                     (User opts in)
                 │                             │
                 ▼                             ▼
    ┌────────────────────┐       ┌──────────────────────────┐
    │  Metadata only:    │       │  PII-stripped data:       │
    │  • Column names    │       │  • Full dataset with      │
    │  • Data types      │       │    identifiers replaced   │
    │  • Summary stats   │       │  • Server-side PII        │
    │  • Value ranges    │       │    verification (2nd pass)│
    │  • Unique counts   │       │  • Sent to LLM for deep  │
    │                    │       │    pattern analysis       │
    └────────┬───────────┘       └────────────┬─────────────┘
             │                                │
             ▼                                ▼
    ┌────────────────────┐       ┌──────────────────────────┐
    │  Rule Engine +     │       │  Full AI Analysis:        │
    │  LLM Ranking       │       │  • Statistical patterns   │
    │  (template recs)   │       │  • Anomaly detection      │
    │                    │       │  • Interpretation advice   │
    │                    │       │  • Template recs + WHY     │
    └────────┬───────────┘       └────────────┬─────────────┘
             │                                │
             └──────────────┬─────────────────┘
                            │
                            ▼
                   ┌─────────────────┐
                   │  ONE-CLICK      │
                   │  PREVIEW CARDS  │
                   │  (with user's   │
                   │   actual data)  │
                   └─────────────────┘
```

> [!IMPORTANT]
> **Layered Privacy Guarantee:**
> 1. **Layer 1 (Client):** PII is detected and stripped/replaced *in the browser* before any data leaves the client
> 2. **Layer 2 (Server):** A secondary PII verification scan runs server-side as a safety net
> 3. **Quick Mode:** Only metadata (column names, types, aggregated stats) is ever sent to the LLM
> 4. **Full Analysis Mode:** PII-stripped data is sent — user must explicitly opt in and review the stripping results first
> 5. **No Training:** Data is never used for model training (ephemeral API calls only)

### 7.3 Template Configuration Schema

Each template is defined as a JSON configuration file, enabling non-code template additions:

```jsonc
{
  "id": "volcano-plot",
  "name": "Volcano Plot",
  "version": "1.0.0",
  "category": "biomedical",
  "tags": ["differential-expression", "significance", "fold-change"],
  "description": "Visualizes differential expression by plotting fold-change against statistical significance.",
  "bestFor": "Identifying significantly up/down-regulated genes from differential expression analysis.",
  
  "dataRequirements": {
    "minColumns": 2,
    "requiredSlots": [
      { "name": "x", "label": "Log2 Fold Change", "acceptedTypes": ["numerical"] },
      { "name": "y", "label": "-log10(p-value)", "acceptedTypes": ["numerical"] }
    ],
    "optionalSlots": [
      { "name": "label", "label": "Gene / Feature Name", "acceptedTypes": ["categorical", "text"] },
      { "name": "color", "label": "Group / Category", "acceptedTypes": ["categorical"] }
    ]
  },
  
  "detectionRules": {
    "columnNameHints": ["fold_change", "log2fc", "logfc", "p_value", "pvalue", "padj", "fdr"],
    "dataShapeHints": {
      "minRows": 10,
      "expectedDistribution": "bimodal-x"
    },
    "confidenceBoost": 0.3
  },
  
  "defaultStyles": {
    "colors": {
      "upregulated": "#E74C3C",
      "downregulated": "#3498DB",
      "nonsignificant": "#BDC3C7"
    },
    "thresholds": {
      "foldChange": 1.0,
      "significance": 0.05
    },
    "axes": {
      "xLabel": "Log₂ Fold Change",
      "yLabel": "-Log₁₀ P-value"
    }
  },
  
  "journalPresets": {
    "ajhg": { "fontFamily": "Arial", "fontSize": 8, "width": 85, "widthUnit": "mm" },
    "ajmg": { "fontFamily": "Arial", "fontSize": 8, "width": 83, "widthUnit": "mm" },
    "gim": { "fontFamily": "Arial", "fontSize": 7, "width": 86, "widthUnit": "mm" },
    "nature_genetics": { "fontFamily": "Arial", "fontSize": 7, "width": 89, "widthUnit": "mm" }
  },
  
  "renderer": "d3",
  "renderModule": "templates/biomedical/volcano-plot/render.ts"
}
```

---

## 8. AI Recommendation Engine

### 8.1 Two-Stage Pipeline (Quick Mode)

**Stage 1: Rule-Based Classification (deterministic, fast)**

```
Input: Parsed data profile (column types, counts, distributions)
                    │
                    ▼
        ┌───────────────────────┐
        │  Rule Engine          │
        │                       │
        │  IF 2 numerical cols  │──▶ Scatter, Line, Bubble (candidate set)
        │  IF 1 cat + 1 num    │──▶ Bar, Box, Violin
        │  IF matrix-shaped    │──▶ Heatmap, Clustered Heatmap
        │  IF has p_value col  │──▶ Volcano, Manhattan, Forest
        │  IF has time col     │──▶ Line, Survival Curve, Area
        │  IF has gene_symbol  │──▶ boost genomics templates
        │  ...                  │
        └───────────┬───────────┘
                    │
                    ▼
        Candidate template set (5–15 options)
        with rule-based confidence scores
```

**Stage 2: AI Ranking & Explanation (contextual, nuanced)**

```
Input: Candidate set + data metadata
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  LLM Prompt (metadata only)               │
        │                                           │
        │  "Given a dataset with columns:           │
        │   - gene_symbol (text, 2,847 unique)      │
        │   - log2FC (float, range: -4.2 to 6.1)   │
        │   - padj (float, range: 0.0 to 1.0)      │
        │   - baseMean (float, range: 0.1 to 50k)  │
        │                                           │
        │   From candidates: [volcano, scatter,     │
        │   heatmap, bar, manhattan]                 │
        │                                           │
        │   Rank the top 3 and explain why each     │
        │   is appropriate for this data."          │
        └───────────────────┬───────────────────────┘
                            │
                            ▼
        Top 3 ranked recommendations with
        natural-language explanations
```

### 8.2 Example Quick Mode AI Output (shown to user)

> **🥇 Recommended: Volcano Plot**
> Your data has `log2FC` and `padj` columns — the hallmarks of differential expression analysis. A volcano plot is the gold-standard visualization for this, showing both the magnitude and significance of changes at a glance.
>
> **🥈 Also suitable: Enhanced Scatter Plot**
> If you want to explore the relationship between `baseMean` and `log2FC`, a scatter plot colored by significance could reveal expression-level biases.
>
> **🥉 Consider: Heatmap**
> If you want to visualize the top 50 differentially expressed genes across samples, a clustered heatmap would show expression patterns clearly.

### 8.3 Full AI Analysis Mode (Deep Dive)

> [!IMPORTANT]
> This is an **opt-in advanced feature** that provides deeper AI-powered data analysis beyond template recommendations. It requires explicit user consent and PII stripping.

**What it does:**

The Full AI Analysis Mode sends PII-stripped data (not just metadata) to the LLM, enabling the AI to perform deeper pattern analysis that isn't possible from summary statistics alone.

**Capabilities:**

| Capability | Description | Example Output |
|---|---|---|
| **Pattern Detection** | Identifies clusters, trends, outliers, and correlations in the data | *"I notice a cluster of 12 variants in the BRCA2 exon 11 region with significantly higher pathogenicity scores than other exons."* |
| **Statistical Insights** | Highlights statistically significant patterns the user may have missed | *"The correlation between variant frequency and clinical significance is r=0.73 (p<0.001) — this is unusually strong and worth investigating."* |
| **Interpretation Advice** | Provides domain-aware suggestions for how to interpret the data | *"Your cohort shows a bimodal distribution in age of onset, which may suggest two distinct disease mechanisms. Consider splitting the analysis by this threshold."* |
| **Visualization Rationale** | Explains not just WHAT figure to use, but WHY — connecting visualization choice to the data story | *"A Kaplan-Meier curve split by genotype group would powerfully demonstrate the survival difference you're seeing between carriers and non-carriers."* |
| **Multi-figure Strategy** | Suggests a coherent set of figures that together tell the complete data story | *"For a manuscript, I'd recommend: (1) demographics table, (2) variant frequency plot, (3) genotype-phenotype heatmap, and (4) survival curves. These four figures cover your cohort, variants, correlations, and outcomes."* |

**Privacy flow for Full Analysis Mode:**

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                  │
│  1. User clicks "Enable Full AI Analysis"                       │
│                           │                                      │
│  2. PII stripping results displayed for review                  │
│     ┌──────────────────────────────────────────────────┐        │
│     │  ⚠ Found 3 potential PII fields:                  │        │
│     │                                                    │        │
│     │  "patient_name"  → will replace with PATIENT_001  │        │
│     │  "dob"           → will replace with age (years)  │        │
│     │  "mrn"           → will replace with ID_001       │        │
│     │                                                    │        │
│     │  [ Review Details ]  [ Strip & Analyze ]  [ Cancel ] │     │
│     └──────────────────────────────────────────────────┘        │
│                           │                                      │
│  3. User confirms → PII-stripped data sent to server            │
│                           │                                      │
│  4. Server-side PII re-verification (safety net)                │
│                           │                                      │
│  5. PII-stripped data → LLM for deep analysis                   │
│                           │                                      │
│  6. AI returns analysis + recommendations + preview data        │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**PII Detection Rules (Client-Side):**

| PII Type | Detection Method | Replacement Strategy |
|---|---|---|
| Patient names | NLP name entity recognition + column name heuristics (`patient_name`, `name`, `subject`) | `PATIENT_001`, `PATIENT_002`, ... |
| Dates of birth | Date format detection + column name heuristics (`dob`, `birth_date`, `date_of_birth`) | Calculated age (integer) or age range |
| Medical record numbers | Alphanumeric pattern matching + column name heuristics (`mrn`, `medical_record`, `chart_number`) | `ID_001`, `ID_002`, ... |
| Email addresses | RFC 5322 regex pattern | Removed entirely |
| Phone numbers | Phone number regex (international formats) | Removed entirely |
| Addresses | Address pattern detection + column name heuristics | Removed entirely |
| SSN / National IDs | Known format patterns (xxx-xx-xxxx, etc.) | Removed entirely |
| Free-text clinical notes | Column name heuristics (`notes`, `comments`, `clinical_notes`) | Flagged for user review — not auto-sent |

> [!CAUTION]
> Free-text clinical notes columns are **never auto-processed**. They are flagged and excluded by default. The user must explicitly review and approve inclusion of any free-text field, understanding that complete PII removal from unstructured text cannot be guaranteed.

### 8.4 One-Click Preview System

The One-Click Preview system renders live visual thumbnails of each recommendation using the user's actual data, enabling instant visual comparison without configuring anything.

**How it works:**

```
┌─────────────────────────────────────────────────────────────────┐
│  AI Recommendations                             [Browse Gallery]│
│                                                                  │
│  ┌──────────────────┐  ┌──────────────────┐  ┌────────────────┐│
│  │  🥇 VOLCANO PLOT │  │  🥈 SCATTER PLOT │  │  🥉 HEATMAP   ││
│  │                  │  │                  │  │                ││
│  │  ┌────────────┐  │  │  ┌────────────┐  │  │  ┌──────────┐ ││
│  │  │ ·  ·  ·    │  │  │  │  ·  ·      │  │  │  │██▓▒░░▒▓█│ ││
│  │  │·  ·    · · │  │  │  │ · ·· ·     │  │  │  │▓▒░░░░▒▓█│ ││
│  │  │ ·  · · ·   │  │  │  │· ·  · · ·  │  │  │  │▒░░░░░░▒▓│ ││
│  │  │  ·   ·     │  │  │  │  · ·  ·    │  │  │  │░░░░░░░░▒│ ││
│  │  └────────────┘  │  │  └────────────┘  │  │  └──────────┘ ││
│  │                  │  │                  │  │                ││
│  │  "Best for your  │  │  "Explore the    │  │  "Visualize   ││
│  │   fold-change &  │  │   baseMean vs    │  │   top 50 DEGs ││
│  │   significance   │  │   fold-change    │  │   across       ││
│  │   data"          │  │   relationship"  │  │   samples"     ││
│  │                  │  │                  │  │                ││
│  │  [👁 Preview]    │  │  [👁 Preview]    │  │  [👁 Preview]  ││
│  │  [✅ Select]     │  │  [✅ Select]     │  │  [✅ Select]   ││
│  └──────────────────┘  └──────────────────┘  └────────────────┘│
│                                                                  │
│  ── Full AI Analysis Available ──────────────────────────────── │
│  │ 🔬 Enable Full AI Analysis for deeper pattern detection,    ││
│  │    interpretation advice, and multi-figure strategy.          ││
│  │    [Learn More] [Enable — requires PII review]              ││
│  └──────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

**Implementation details:**

- **Thumbnail previews** are rendered client-side using D3.js with the user's actual data (lightweight, low-detail versions)
- **Full preview** (clicking 👁) renders the complete figure at full fidelity in a modal overlay
- **Gallery browsing** shows all 38 templates with live data previews — the user's data is auto-mapped to each template's slots using best-effort column matching
- **Zero-config:** Previews use intelligent defaults (auto-detect axes, auto-scale, auto-color) so the user sees a useful visualization immediately
- **Performance:** Thumbnails are rendered progressively — top 3 recommendations render first, gallery thumbnails lazy-load on scroll

---

## 9. Visual Editor Specification

### 9.1 Editor Layout

```
┌──────────────────────────────────────────────────────────────────────┐
│  Toolbar: [Undo] [Redo] [Zoom] [Grid] [Journal: AJHG ▾]  [Export] │
├────────────────────┬─────────────────────────────────────────────────┤
│                    │                                                 │
│   Properties       │                                                 │
│   Panel             │              Live SVG Preview                   │
│                    │                                                 │
│  ┌──────────────┐  │         (Real-time rendering of the             │
│  │ Data Mapping │  │          figure with current settings)           │
│  │              │  │                                                 │
│  │ X: log2FC ▾  │  │                                                 │
│  │ Y: padj   ▾  │  │                                                 │
│  │ Label: gene▾ │  │                                                 │
│  └──────────────┘  │                                                 │
│                    │                                                 │
│  ┌──────────────┐  │                                                 │
│  │ Colors       │  │                                                 │
│  │ Typography   │  │                                                 │
│  │ Axes & Grid  │  │                                                 │
│  │ Legend        │  │                                                 │
│  │ Annotations  │  │                                                 │
│  │ Dimensions   │  │                                                 │
│  │ Accessibility│  │                                                 │
│  └──────────────┘  │                                                 │
│                    │                                                 │
├────────────────────┴─────────────────────────────────────────────────┤
│  Data Preview: [gene_symbol | log2FC | padj | baseMean] (scrollable)│
└──────────────────────────────────────────────────────────────────────┘
```

### 9.2 Journal Preset System — Genomics Journals

| Journal | Abbreviation | Font | Min Font Size | Single Col Width | Double Col Width | DPI | Color Space |
|---|---|---|---|---|---|---|---|
| American Journal of Human Genetics | AJHG | Arial | 8pt | 85mm | 174mm | 300 | RGB |
| American Journal of Medical Genetics | AJMG | Arial | 8pt | 83mm | 170mm | 300 | RGB |
| Genetics in Medicine | GIM | Arial | 7pt | 86mm | 178mm | 300 | RGB |
| European Journal of Human Genetics | EJHG | Arial | 7pt | 84mm | 174mm | 300 | RGB |
| Genome Medicine | GM | Arial | 7pt | 85mm | 170mm | 300 | RGB |
| Nature Genetics | NG | Arial | 5pt | 89mm | 183mm | 300 | RGB |
| Human Mutation | HM | Arial | 8pt | 83mm | 170mm | 300 | RGB |
| Orphanet Journal of Rare Diseases | OJRD | Arial | 8pt | 83mm | 170mm | 300 | RGB |
| Genetic Testing and Molecular Biomarkers | GTMB | Times New Roman | 8pt | 84mm | 174mm | 300 | RGB |
| Clinical Genetics | CG | Arial | 7pt | 84mm | 174mm | 300 | RGB |

> [!TIP]
> Journal presets are stored as JSON configurations and are easily extensible. Users can request new journal presets, and we can add them without code changes. The preset values above should be verified against each journal's current author guidelines before v1 launch.

### 9.3 Accessibility Options

Colorblind-safe palettes and WCAG AA-compliant settings are **offered as options** in the editor, not enforced by default:

- **Accessibility panel** in the Properties sidebar
- Toggle: "Use colorblind-safe palette" — applies curated palettes (e.g., Okabe-Ito, viridis)
- Toggle: "Enforce high contrast" — adjusts colors and borders to meet WCAG AA
- Preview mode: "Simulate color vision deficiency" — shows how the figure looks under protanopia, deuteranopia, tritanopia

### 9.4 Publication QA and Paper-Wide Style (Design Addendum)

> [!NOTE]
> Added in v0.3.0. Inspired by public figure-design practice (MIT-licensed [Scientific Figure Design](https://github.com/qhy991/Scientific-Figure-Design)). The numeric defaults below are generic fallbacks, not substitutes for each journal's author guidelines.

Figurism currently judges figure quality through the live preview and per-journal presets (§9.2) alone. Three additions make output trustworthy at submission time.

#### 9.4.1 Frozen paper-wide palette

- **Scope:** a paper style belongs to a manuscript/workspace, not a single figure. All figures in that paper bind to it.
- **Roles, assigned once then frozen:** `ours` (focal method), recurring baselines, bounds/thresholds, success, failure, and neutral/context.
- **Binding:** each style carries `paperId`, `paletteId`, `status: draft | frozen`, and a content hash. Saved figures and exported artifacts record the bound `paletteId` + hash; a mismatch fails the cross-figure audit.
- **Seed defaults:** Arial/Helvetica; blue `#2563EB` (data/input), purple `#7C3AED` (model/method), orange `#B45309` (optimization/caution), green `#15803D` (success), red `#B91C1C` (failure), neutral `#64748B` (context). Maximum 5 semantic hues plus neutrals; ≥4.5:1 text contrast; status never encoded by red/green alone.
- **UI:** "Paper style" entry in the workspace — assign roles → review → freeze. Frozen styles are immutable; editing creates a new version. A "Check paper consistency" action reports drift across all saved figures.
- **Relationship to existing features:** extends §9.3 (colorblind-safe palettes become a palette-level property); journal presets (§9.2) remain authoritative for font, width, and DPI.

#### 9.4.2 Strict publication QA gate

Run in the browser before the final export. Produce a per-figure report. Rule precedence:

1. **Journal preset (§9.2)** — highest precedence.
2. **Workspace paper style (§9.4.1)** — colors and semantic roles.
3. **Generic publication defaults below** — fallback only.

| Check | Generic default |
|---|---|
| Canvas width | 85 mm single column (acceptable 82–90); 178 mm double (170–180) |
| Primary label | 8–9 pt preferred; absolute floor 7 pt |
| Type sizes | ≤3 visible sizes; ≤2 font families |
| Strokes | 0.8–1.0 pt supporting; 1.0–1.4 pt primary; ≤1.6 pt emphasis |
| Color | ≤5 semantic hues + neutrals; text contrast ≥4.5:1; redundant status cues |
| Effects | No gradients, glow, shadows, glass, faux 3D, or rasterized text |
| Raster output | PNG ≥300 dpi |
| Integrity | No clipped labels, overlapping legends, hidden data, or truncated axes without disclosure |

- **Fail behavior:** block *final* export with a specific, locatable reason; preview/thumbnail exports may warn only. A user may override an individual check with a recorded reason; overrides are stored in the figure config and listed in the QA report.
- **Conflict handling:** journal presets win over generic defaults and the override is logged. For example, Nature Genetics' 5 pt minimum and 183 mm double-column width supersede the generic 7 pt / 170–180 mm values.
- **Human-readable checks:** the report ends with the five-second test (takeaway, comparison, good/bad direction) and the caption test (conditions, metric, baseline, uncertainty, conclusion). These are advisory prompts, never auto-scored quality claims.

#### 9.4.3 Three-artifact delivery model

Every finalized figure produces three linked artifacts, matching §5 Steps 4–5:

| Artifact | Purpose | Figurism representation |
|---|---|---|
| Editable source | Reopen and change data mapping, annotations, and palette binding | Saved figure config: template + data mapping + style/palette IDs + QA overrides in the workspace |
| Vector master | Submission-ready figure | SVG (primary) and PDF derived from it, with fonts embedded |
| Review preview | Fast visual check, never for submission | PNG ≥300 dpi |

The editable source is the source of truth; vector masters and previews are regenerated from it, and re-exporting never modifies the source. This gives "save to workspace for future editing" (§5 Step 5) a concrete meaning and enables the drift audit in §9.4.1.

**Integration points:** pre-export check in the visual editor; saved-figure schema gains `paperStyleId`, `paletteHash`, and `qaOverrides` fields.

**Phasing:** generic QA gate and three-artifact model in Phase 3 (with workspace save/load); paper-wide palette editor and cross-figure audit in v1.1 — no expansion of the v1 MVP scope.

---

## 10. Access Model & Deployment (Non-Commercial)

Figurism is a non-commercial research tool. There are no paid tiers, subscriptions, usage quotas, watermarks, or billing infrastructure.

### Access principles

- **All 38+ templates** are available to every user, including biomedical, genomics, styled tables, and composite figures.
- **Full feature parity:** visual editor, AI recommendations, Full AI Analysis Mode (with PII stripping), one-click preview, journal presets, and all export formats (SVG, PDF, PNG ≥300 dpi, TIFF).
- **No watermarks** on any export.
- **Unlimited figure saves** in the local workspace.
- **Self-hosting:** a lab or institution can deploy the full stack with its own LLM credentials; a hosted service is not required.
- **Google OAuth** is for convenient sign-in only, not a gate for feature access. A local/offline mode without OAuth is a v1.1 consideration.

### Sustainability (non-commercial)

- LLM/API calls are the only variable cost. Users may supply their own API key or point the service at a self-hosted model.
- Response caching, metadata-only Quick Mode as the default, and local processing minimize external calls.
- Hosting for any shared demo instance is covered by the project's institution or grants; no user billing is planned.

### What changed from v0.2.0

Free/Pro/Institutional tiers, Stripe subscriptions, per-month save limits, 150 dpi watermarked PNGs, and paid-only access to genomics presets and Full AI Analysis Mode are no longer part of the design.

---

## 11. Technical Stack

> [!NOTE]
> **Decision, December 2026:** there is no Python service and no Redis. The browser does the parsing, statistics and
> exports. Next.js routes only handle sign-in and saved figures. A saved figure of a signed-in user includes its data.
> AI features wait until there is clear user consent and a personal-data check on the server.
> Parts of this section that mention FastAPI, Redis, S3 or an LLM describe the older plan.

| Layer | Technology | Rationale |
|---|---|---|
| **Frontend Framework** | Next.js 15 (App Router) + TypeScript | SSR for SEO (template gallery pages), React ecosystem, API routes |
| **SVG Rendering** | D3.js v7 | Maximum control over publication-quality SVG output |
| **Interactive Charts** | Plotly.js | For interactive HTML export and data exploration mode |
| **CSV Parsing (client)** | Papa Parse | Fast, streaming CSV parsing in the browser |
| **PII Detection (client)** | Custom regex + heuristics module | Client-side PII scanning before data leaves browser |
| **State Management** | Zustand | Lightweight, fits the editor's frequent updates |
| **Styling** | Tailwind CSS + Radix UI | Rapid UI development with accessible components |
| **Backend API** | Next.js API Routes (Node.js) | Auth, file handling, template serving, export pipeline |
| **Data Processing** | Python 3.12 + FastAPI | Data parsing, statistical profiling, AI orchestration |
| **Data Libraries** | pandas, numpy, scipy | Column type inference, summary statistics, distributions |
| **PII Verification (server)** | presidio (Microsoft) or custom | Server-side secondary PII scan as safety net |
| **Database** | PostgreSQL (via Prisma ORM) | User accounts, saved figures, workspaces |
| **Cache** | Redis | Sessions, rate limiting, AI response caching |
| **File Storage** | S3-compatible (e.g., Cloudflare R2) | Uploaded data files, exported figures |
| **Auth** | Auth.js (NextAuth) — Google OAuth only | Simple, researcher-friendly login |
| **AI / LLM** | OpenAI API (GPT-4o) or Anthropic (Claude) | Template recommendations + Full AI Analysis |
| **Export Pipeline** | Sharp (PNG/TIFF), PDFKit or Puppeteer (PDF) | Server-side format conversion from SVG |
| **Deployment** | Vercel (frontend) + Railway/Fly.io (Python API) | Serverless frontend, containerized Python backend |
| **Monitoring** | Sentry + PostHog | Error tracking + product analytics |

---

## 12. Development Phases & Roadmap

### Phase 1: Foundation (Weeks 1–4)

- [ ] Project scaffolding: Next.js + FastAPI monorepo setup
- [ ] Authentication system (Google OAuth via Auth.js)
- [ ] Client-side CSV/TSV parsing with Papa Parse
- [ ] Client-side PII detection & stripping module
- [ ] Data preview UI with column type editing
- [ ] Template configuration schema & loader
- [ ] 5 foundational templates: Bar, Scatter, Line, Box Plot, Heatmap
- [ ] Basic SVG rendering with D3.js
- [ ] PNG export (300 DPI)
- [ ] Built-in sample datasets (DESeq2 output, GWAS summary, patient demographics)

### Phase 2: Core Product (Weeks 5–8)

- [ ] Rule-based recommendation engine
- [ ] AI recommendation integration (LLM API — Quick Mode)
- [ ] One-click preview system (thumbnail + full preview)
- [ ] Template gallery UI with search and filtering
- [ ] Remaining universal + biomedical templates (templates 1–22)
- [ ] Visual editor: colors, typography, axes, legends
- [ ] SVG + PDF export
- [ ] Genomics journal presets (AJHG, AJMG, GIM)

### Phase 3: Genomics, AI Analysis & Polish (Weeks 9–12)

- [ ] Full AI Analysis Mode with PII-stripped data
- [ ] Server-side PII verification (secondary safety net)
- [ ] Genomics-specific templates (templates 23–30)
- [ ] Styled table templates (templates 31–35)
- [ ] Advanced templates: multi-panel, Venn/UpSet, Sankey (templates 36–38)
- [ ] Annotation system (arrows, labels, highlights)
- [ ] Excel file upload support
- [ ] Copy-paste data input
- [ ] Remaining journal presets (Nature Genetics, EJHG, Orphanet)
- [ ] Accessibility options (colorblind palettes, high contrast, CVD simulation)
- [ ] User workspace: save, load, and organize figures
- [ ] Publication QA gate (§9.4.2) and three-artifact delivery model (§9.4.3)

### Phase 4: Launch & Community (Weeks 13–16)

- [ ] Project documentation, contribution guide, and self-hosting instructions
- [ ] Landing page / project site
- [ ] Onboarding tutorial / walkthrough
- [ ] TIFF export
- [ ] Performance optimization and load testing
- [ ] Beta launch with target user group
- [ ] Feedback collection and iteration

### Future Phases (Post-Launch)

- [ ] **v1.1:** Interactive HTML export, PPTX export, ClinVar/gnomAD API connections, paper-wide palette editor and cross-figure drift audit (§9.4.1), optional offline/no-OAuth mode
- [ ] **v2.0:** Python package (`pip install figurism`), user-created custom templates, community template library
- [ ] **v2.1:** Real-time collaboration, lab workspace sharing
- [ ] **v3.0:** AI-powered "describe your experiment" → full figure pipeline

---

## 13. Success Metrics & KPIs

| Metric | Target (3 months post-launch) | Measurement |
|---|---|---|
| **Registered users** | 1,000+ | Auth system |
| **Monthly active users** | 300+ | PostHog analytics |
| **Figures exported** | 5,000+ total | Export pipeline logs |
| **AI recommendation acceptance rate** | >60% | Click-through tracking |
| **Full AI Analysis opt-in rate** | >30% of active users | Feature analytics |
| **One-click preview → Select rate** | >70% | Click-through tracking |
| **Community contributions** (templates, journal presets, docs) | ≥10 external PRs | Repository activity |
| **Time to first figure** | <5 minutes | Session recording |
| **NPS (researcher satisfaction)** | >40 | In-app survey |

---

## 14. Risks & Mitigations

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| **LLM API costs scale unpredictably** | High | Medium | Cache AI responses for similar data profiles; support BYO API keys and self-hosted models; batch requests |
| **PII stripping misses sensitive data** | Critical | Medium | Two-layer defense (client + server); conservative defaults (flag uncertain fields); user review step; exclude free-text by default |
| **Researchers won't trust cloud tools with genomic data** | High | Medium | Transparent privacy architecture; PII stripping demo; metadata-only default mode |
| **D3.js template development is slow** | Medium | High | Build a robust template abstraction layer; invest in reusable chart components |
| **Journal formatting requirements change** | Low | Medium | Store presets as editable JSON configs; allow users to report/request updates |
| **Competitor launches similar product** | Medium | Low | Move fast; deep genomics specialization + Full AI Analysis is our moat |
| **Complex visual editor scope creep** | High | High | Strict MVP scope; ship basic editor first, add features based on user demand |
| **One-click previews slow with large datasets** | Medium | Medium | Client-side sampling (render preview with first N rows); progressive loading |

---

## 15. Resolved Questions

> [!NOTE]
> All questions from v0.1.0 have been resolved:

| # | Question | Resolution |
|---|---|---|
| 1 | ORCID authentication priority | **Resolved:** No ORCID. Google login only via Auth.js. Simple and sufficient. |
| 2 | Client-side vs. server-side data processing | **Resolved:** Hybrid approach. CSV parsing + PII stripping in the browser (client). Statistical profiling + AI orchestration on the server (Python). |
| 3 | Template extensibility for users | **Resolved:** Deferred to v2. Users will be able to create and save custom template configurations. |
| 4 | Color accessibility | **Resolved:** Offered as an option in the visual editor. Colorblind-safe palettes, high contrast mode, and CVD simulation are available but not enforced by default. |
| 5 | Sample datasets | **Resolved:** Yes. Ship built-in sample datasets (DESeq2 output, GWAS summary, patient demographics table) so users can explore templates without uploading their own data. |

---

## Appendix A: Competitive Landscape Detail

| Feature | Figurism | Prism | BioRender | Tableau | Seaborn/ggplot2 |
|---|---|---|---|---|---|
| No-code figure creation | ✅ | ✅ | ✅ | ✅ | ❌ |
| AI-powered recommendations | ✅ | ❌ | ❌ | ❌ | ❌ |
| Full AI data analysis | ✅ | ❌ | ❌ | Limited | ❌ |
| One-click preview | ✅ | ❌ | ❌ | Partial | ❌ |
| Publication-ready templates | ✅ | Partial | ❌ (drawing) | ❌ | Partial |
| Genomics journal presets | ✅ | ❌ | ❌ | ❌ | ❌ |
| Genomics-specialized templates | ✅ | Limited | ❌ | ❌ | Limited |
| PII stripping (built-in) | ✅ | N/A | N/A | ❌ | N/A |
| Styled publication tables | ✅ | ❌ | ❌ | ✅ | ❌ |
| Non-commercial / self-hostable | ✅ | ❌ | ❌ | ❌ | ✅ (OSS) |
| Web-based | ✅ | ❌ (desktop) | ✅ | ✅ | ❌ (code) |

---

*This is a living document. It will be updated as requirements evolve and user feedback is collected.*
