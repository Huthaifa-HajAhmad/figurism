# Figurism — Design System

**Version:** 1.0.0
**Design Language:** Scholarly Modern
**Status:** 🟡 Awaiting Approval

---

## Design Philosophy

Figurism's design language is **Scholarly Modern** — a deliberate blend of contemporary SaaS sleekness and warm academic elegance. The interface should feel like it was designed by someone who reads Nature and uses Linear.

### Guiding Principles

| Principle | What It Means in Practice |
|---|---|
| **Warm Authority** | The UI inspires trust and professionalism without feeling cold or clinical. Warm neutrals instead of sterile grays. |
| **Quiet Confidence** | Premium quality communicated through restraint — subtle shadows, generous whitespace, precise alignment — not through flashy effects. |
| **Data First** | Every pixel of chrome exists to serve the data and the figure. The chart canvas is the hero; the UI is the stage. |
| **Scholarly Touch** | Serif headings and warm tones signal academic seriousness. This isn't a generic dashboard tool — it's for people who publish. |
| **Effortless Clarity** | Complex scientific data, presented simply. Dense information should never feel overwhelming. |

---

## Visual Reference

### Editor View
![Figurism Editor — volcano plot with properties panel, AJHG journal preset, and data table](C:\Users\HSA19\.gemini\antigravity\brain\a0657e22-b095-4ea8-ae4b-d8399669f16b\figurism_editor_mockup_1788169461322.jpg)

### AI Recommendations View
![Figurism Recommendations — three ranked suggestion cards with live chart previews and browsable template gallery below](C:\Users\HSA19\.gemini\antigravity\brain\a0657e22-b095-4ea8-ae4b-d8399669f16b\figurism_recommendations_1788169488756.jpg)

---

## Color System

### Core Palette

| Token | Hex | Usage |
|---|---|---|
| **Canvas** | `#FAFAF8` | Page background — warm off-white |
| **Surface** | `#F5F4F0` | Cards, panels, sidebar background |
| **Surface Elevated** | `#FFFFFF` | Elevated cards, modals, chart canvas |
| **Border** | `#E8E6E1` | Subtle borders, dividers |
| **Border Strong** | `#D4D1CA` | Focused input borders, active states |
| **Text Primary** | `#1A1918` | Headings, primary content |
| **Text Secondary** | `#6B6860` | Descriptions, labels, metadata |
| **Text Tertiary** | `#9C9890` | Placeholders, disabled states |
| **Text Inverse** | `#FAFAF8` | Text on dark/accent backgrounds |

### Accent Colors

| Token | Hex | Usage |
|---|---|---|
| **Accent** | `#0D7377` | Primary CTA buttons, active nav items, links |
| **Accent Hover** | `#0A5C5F` | Hover state for accent elements |
| **Accent Light** | `#E6F4F4` | Accent background tints (tags, badges, highlights) |
| **Accent Subtle** | `#F0F9F9` | Very subtle accent backgrounds (selected rows, active sidebar items) |

### Status Colors

| Token | Hex | Usage |
|---|---|---|
| **Success** | `#047857` | Success messages, confirmed actions |
| **Warning** | `#D97706` | Warnings, PII detection alerts |
| **Error** | `#DC2626` | Errors, destructive actions |
| **Info** | `#2563EB` | Informational messages, tips |

### Dark Mode Palette

| Token | Light | Dark |
|---|---|---|
| **Canvas** | `#FAFAF8` | `#141413` |
| **Surface** | `#F5F4F0` | `#1E1E1C` |
| **Surface Elevated** | `#FFFFFF` | `#282826` |
| **Border** | `#E8E6E1` | `#3A3936` |
| **Border Strong** | `#D4D1CA` | `#504E49` |
| **Text Primary** | `#1A1918` | `#F5F4F0` |
| **Text Secondary** | `#6B6860` | `#A8A49C` |
| **Text Tertiary** | `#9C9890` | `#706C64` |
| **Accent** | `#0D7377` | `#14B8B8` |
| **Accent Light** | `#E6F4F4` | `#0D73771A` |

---

## Typography

### Font Stack

| Role | Font | Fallback | Weight | Usage |
|---|---|---|---|---|
| **Display / Headings** | DM Serif Display | Georgia, serif | 400 (Regular) | Page titles, section headers, figure titles |
| **Body / UI** | DM Sans | system-ui, sans-serif | 400, 500, 700 | Body text, labels, buttons, navigation |
| **Data / Code** | JetBrains Mono | monospace | 400 | Data values, column names, code snippets, axis tick labels |

### Type Scale

| Level | Font | Size | Weight | Line Height | Letter Spacing | Usage |
|---|---|---|---|---|---|---|
| **Display** | DM Serif Display | 32px | 400 | 1.2 | -0.02em | Page titles ("Data Visualization Editor") |
| **H1** | DM Serif Display | 24px | 400 | 1.3 | -0.01em | Section titles ("AI Recommendations") |
| **H2** | DM Serif Display | 20px | 400 | 1.3 | -0.01em | Card titles ("Volcano Plot") |
| **H3** | DM Sans | 16px | 600 | 1.4 | 0 | Subsection headers ("Colors", "Typography") |
| **Body** | DM Sans | 14px | 400 | 1.5 | 0 | Main content text |
| **Body Small** | DM Sans | 13px | 400 | 1.5 | 0 | Secondary descriptions, metadata |
| **Caption** | DM Sans | 12px | 500 | 1.4 | 0.01em | Labels, badges, timestamps |
| **Data** | JetBrains Mono | 13px | 400 | 1.4 | 0 | Data table cells, axis values |
| **Data Small** | JetBrains Mono | 11px | 400 | 1.3 | 0 | Compact data displays |

---

## Spacing & Layout

### Spacing Scale (4px base)

| Token | Value | Usage |
|---|---|---|
| `space-1` | 4px | Tight gaps (icon to label) |
| `space-2` | 8px | Inner padding, compact gaps |
| `space-3` | 12px | Default gap between related elements |
| `space-4` | 16px | Standard padding, card inner spacing |
| `space-5` | 20px | Section gaps |
| `space-6` | 24px | Panel padding, larger section gaps |
| `space-8` | 32px | Major section separators |
| `space-10` | 40px | Page-level spacing |
| `space-12` | 48px | Hero spacing, top-level margins |
| `space-16` | 64px | Extra-large spacing (landing page sections) |

### Layout Principles

- **Spacious by default:** Generous padding (Notion-inspired). Minimum 16px padding on cards, 24px on panels.
- **Content width:** Max content width 1440px, centered.
- **Sidebar:** 260px default width, collapsible to 64px (icon-only mode).
- **Properties panel:** 320px width, scrollable.
- **Chart canvas:** Fills remaining space, maintains aspect ratio.

---

## Border Radius

| Token | Value | Usage |
|---|---|---|
| `radius-sm` | 6px | Input fields, small buttons, badges |
| `radius-md` | 8px | Cards, dropdowns, panels |
| `radius-lg` | 12px | Recommendation cards, dialogs, modals |
| `radius-xl` | 16px | Feature cards, hero elements |
| `radius-full` | 9999px | Pills, circular buttons, avatar |

---

## Shadows

| Token | Value | Usage |
|---|---|---|
| `shadow-xs` | `0 1px 2px rgba(26, 25, 24, 0.04)` | Subtle depth for inputs, small elements |
| `shadow-sm` | `0 1px 3px rgba(26, 25, 24, 0.06), 0 1px 2px rgba(26, 25, 24, 0.04)` | Cards, dropdown menus |
| `shadow-md` | `0 4px 6px rgba(26, 25, 24, 0.06), 0 2px 4px rgba(26, 25, 24, 0.04)` | Elevated cards, recommendation cards |
| `shadow-lg` | `0 10px 15px rgba(26, 25, 24, 0.08), 0 4px 6px rgba(26, 25, 24, 0.04)` | Modals, dialogs, popovers |
| `shadow-xl` | `0 20px 25px rgba(26, 25, 24, 0.10), 0 8px 10px rgba(26, 25, 24, 0.04)` | Full-screen preview overlay |

---

## Glassmorphism

Used selectively on the sidebar, floating panels, and recommendation cards.

```css
.glass-panel {
  background: rgba(245, 244, 240, 0.72);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(232, 230, 225, 0.60);
}

/* Dark mode variant */
.dark .glass-panel {
  background: rgba(30, 30, 28, 0.72);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(58, 57, 54, 0.60);
}
```

> [!NOTE]
> Glassmorphism should be used with restraint — only on elements that float above content (sidebar, toolbar, preview overlays). Never on the main content area or data tables.

---

## Animation & Motion

### Principles

- **Purposeful:** Every animation communicates state change or guides attention. No decorative motion.
- **Subtle:** Transitions should be felt, not noticed. The user should focus on their data, not the UI moving.
- **Fast:** Default duration is 150–200ms. Nothing should feel sluggish.

### Transition Specs

| Context | Duration | Easing | Properties |
|---|---|---|---|
| **Button hover/focus** | 150ms | `ease-in-out` | `background-color`, `border-color`, `box-shadow` |
| **Card hover** | 200ms | `ease-out` | `box-shadow`, `transform` (subtle `translateY(-1px)`) |
| **Panel expand/collapse** | 250ms | `cubic-bezier(0.4, 0, 0.2, 1)` | `height`, `opacity` |
| **Modal enter** | 200ms | `cubic-bezier(0, 0, 0.2, 1)` | `opacity`, `transform` (scale 0.95→1) |
| **Modal exit** | 150ms | `cubic-bezier(0.4, 0, 1, 1)` | `opacity`, `transform` |
| **Skeleton loader** | 1.5s loop | `ease-in-out` | Shimmer gradient animation |
| **Chart render** | 300ms | `ease-out` | SVG element `opacity` (staggered fade-in) |
| **Toast notification** | 200ms in, 150ms out | `ease-out` / `ease-in` | `opacity`, `translateY` |

### Skeleton Loaders

Used during data parsing, AI recommendation loading, and chart rendering:

```css
.skeleton {
  background: linear-gradient(
    90deg,
    #F5F4F0 25%,
    #EBE9E4 50%,
    #F5F4F0 75%
  );
  background-size: 200% 100%;
  animation: shimmer 1.5s ease-in-out infinite;
}

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
```

---

## Component Style Guide

### Buttons

| Variant | Background | Text | Border | Usage |
|---|---|---|---|---|
| **Primary** | `accent` (#0D7377) | `text-inverse` | none | Main CTAs: "Export", "Select", "Analyze" |
| **Secondary** | `transparent` | `text-primary` | `border` (#E8E6E1) | Secondary actions: "Cancel", "Browse Gallery" |
| **Ghost** | `transparent` | `text-secondary` | none | Tertiary actions: "Undo", "Redo", toolbar icons |
| **Danger** | `error` (#DC2626) | `text-inverse` | none | Destructive: "Delete Figure", "Remove Data" |

All buttons: `radius-sm` (6px), `padding: 8px 16px`, `font-weight: 500`, `font-size: 14px`.

### Cards

```
┌─────────────────────────────────┐
│  Surface Elevated (#FFFFFF)     │
│  shadow-sm                      │
│  radius-md (8px)                │
│  border: 1px solid #E8E6E1     │
│  padding: 16px                  │
│                                 │
│  On hover:                      │
│    shadow-md                    │
│    translateY(-1px)             │
│    border-color: #D4D1CA       │
└─────────────────────────────────┘
```

### Recommendation Cards (special)

```
┌─────────────────────────────────┐
│  Glassmorphism background       │
│  shadow-md                      │
│  radius-lg (12px)               │
│  border: 1px solid rgba(...)    │
│  padding: 20px                  │
│                                 │
│  Medal badge: positioned        │
│  absolutely, top-left           │
│                                 │
│  Chart thumbnail: radius-md,    │
│  border: 1px solid #E8E6E1     │
│                                 │
│  On hover:                      │
│    shadow-lg                    │
│    translateY(-2px)             │
└─────────────────────────────────┘
```

### Input Fields

- Background: `surface-elevated` (#FFFFFF)
- Border: `border` (#E8E6E1), on focus: `accent` (#0D7377)
- Radius: `radius-sm` (6px)
- Padding: `8px 12px`
- Font: DM Sans 14px
- Focus ring: `0 0 0 3px accent-light` (#E6F4F4)

### Sidebar

- Background: `glass-panel` (glassmorphism)
- Width: 260px (expanded), 64px (collapsed)
- Nav items: 40px height, `radius-sm`, full-width
- Active item: `accent-subtle` background, `accent` text color, `accent` left border (3px)
- Hover: `surface` background
- Icons: 20px, `text-secondary` default, `accent` when active

### Toolbar

- Background: `surface-elevated` with `shadow-xs`
- Height: 56px
- Positioned sticky at top
- Items spaced with `space-3` gaps
- Journal preset dropdown styled with accent highlight

### Data Table

- Header row: `surface` background, DM Sans 12px weight 600, `text-secondary`
- Data cells: JetBrains Mono 13px, `text-primary`
- Row hover: `accent-subtle` background
- Alternating rows: slight opacity difference (optional)
- Border: horizontal dividers only (`border` color)

---

## Iconography

**Icon Library:** [Lucide](https://lucide.dev/) — clean, consistent, open-source.

| Context | Icon Style |
|---|---|
| Navigation | 20px, 1.5px stroke, `text-secondary` |
| Toolbar | 18px, 1.5px stroke, `text-secondary` |
| Inline (buttons, labels) | 16px, 1.5px stroke, inherits text color |
| Status | 16px, filled variant where available |

---

## Data Visualization Palette

These are the default color palettes used within the chart renderers, separate from the UI palette.

### Categorical Palette (up to 10 categories)

```
#0D7377  Deep Teal
#E07A5F  Terra Cotta
#3D405B  Charcoal Blue
#81B29A  Sage
#F2CC8F  Sand
#6D597A  Plum
#B56576  Rose
#355070  Navy
#EAAC8B  Peach
#56A3A6  Light Teal
```

### Sequential Palette (heatmaps, continuous scales)

```
Teal sequential: #F0F9F9 → #B2DFDB → #4DB6AC → #0D7377 → #004D4D
```

### Diverging Palette (volcano plots, fold-change)

```
Coral → Neutral → Teal: #E07A5F → #F5F4F0 → #0D7377
```

### Colorblind-Safe Alternative (offered in accessibility options)

```
Okabe-Ito: #E69F00 #56B4E9 #009E73 #F0E442 #0072B2 #D55E00 #CC79A7 #000000
```

---

## Tailwind CSS v4 Theme Configuration

```ts
// tailwind.config.ts
import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        canvas: "var(--color-canvas)",
        surface: {
          DEFAULT: "var(--color-surface)",
          elevated: "var(--color-surface-elevated)",
        },
        border: {
          DEFAULT: "var(--color-border)",
          strong: "var(--color-border-strong)",
        },
        text: {
          primary: "var(--color-text-primary)",
          secondary: "var(--color-text-secondary)",
          tertiary: "var(--color-text-tertiary)",
          inverse: "var(--color-text-inverse)",
        },
        accent: {
          DEFAULT: "var(--color-accent)",
          hover: "var(--color-accent-hover)",
          light: "var(--color-accent-light)",
          subtle: "var(--color-accent-subtle)",
        },
        success: "var(--color-success)",
        warning: "var(--color-warning)",
        error: "var(--color-error)",
        info: "var(--color-info)",
      },
      fontFamily: {
        display: ['"DM Serif Display"', "Georgia", "serif"],
        body: ['"DM Sans"', "system-ui", "sans-serif"],
        data: ['"JetBrains Mono"', "monospace"],
      },
      fontSize: {
        display: ["32px", { lineHeight: "1.2", letterSpacing: "-0.02em" }],
        h1: ["24px", { lineHeight: "1.3", letterSpacing: "-0.01em" }],
        h2: ["20px", { lineHeight: "1.3", letterSpacing: "-0.01em" }],
        h3: ["16px", { lineHeight: "1.4", letterSpacing: "0" }],
        body: ["14px", { lineHeight: "1.5" }],
        "body-sm": ["13px", { lineHeight: "1.5" }],
        caption: ["12px", { lineHeight: "1.4", letterSpacing: "0.01em" }],
        data: ["13px", { lineHeight: "1.4" }],
        "data-sm": ["11px", { lineHeight: "1.3" }],
      },
      borderRadius: {
        sm: "6px",
        md: "8px",
        lg: "12px",
        xl: "16px",
      },
      boxShadow: {
        xs: "0 1px 2px rgba(26, 25, 24, 0.04)",
        sm: "0 1px 3px rgba(26, 25, 24, 0.06), 0 1px 2px rgba(26, 25, 24, 0.04)",
        md: "0 4px 6px rgba(26, 25, 24, 0.06), 0 2px 4px rgba(26, 25, 24, 0.04)",
        lg: "0 10px 15px rgba(26, 25, 24, 0.08), 0 4px 6px rgba(26, 25, 24, 0.04)",
        xl: "0 20px 25px rgba(26, 25, 24, 0.10), 0 8px 10px rgba(26, 25, 24, 0.04)",
      },
      spacing: {
        "1": "4px",
        "2": "8px",
        "3": "12px",
        "4": "16px",
        "5": "20px",
        "6": "24px",
        "8": "32px",
        "10": "40px",
        "12": "48px",
        "16": "64px",
      },
    },
  },
} satisfies Config;
```

### CSS Custom Properties (Light / Dark)

```css
/* globals.css */
@layer base {
  :root {
    --color-canvas: #FAFAF8;
    --color-surface: #F5F4F0;
    --color-surface-elevated: #FFFFFF;
    --color-border: #E8E6E1;
    --color-border-strong: #D4D1CA;
    --color-text-primary: #1A1918;
    --color-text-secondary: #6B6860;
    --color-text-tertiary: #9C9890;
    --color-text-inverse: #FAFAF8;
    --color-accent: #0D7377;
    --color-accent-hover: #0A5C5F;
    --color-accent-light: #E6F4F4;
    --color-accent-subtle: #F0F9F9;
    --color-success: #047857;
    --color-warning: #D97706;
    --color-error: #DC2626;
    --color-info: #2563EB;
  }

  .dark {
    --color-canvas: #141413;
    --color-surface: #1E1E1C;
    --color-surface-elevated: #282826;
    --color-border: #3A3936;
    --color-border-strong: #504E49;
    --color-text-primary: #F5F4F0;
    --color-text-secondary: #A8A49C;
    --color-text-tertiary: #706C64;
    --color-text-inverse: #141413;
    --color-accent: #14B8B8;
    --color-accent-hover: #0D9999;
    --color-accent-light: rgba(13, 115, 119, 0.1);
    --color-accent-subtle: rgba(13, 115, 119, 0.05);
    --color-success: #059669;
    --color-warning: #F59E0B;
    --color-error: #EF4444;
    --color-info: #3B82F6;
  }
}
```

---

*This design system is a living document. It will evolve as the product matures and we gather user feedback on the visual experience.*
