# The look of Figurism

The figure is the most important thing on every page. The interface around it is light, calm and quiet.
Figures have their own colours and fonts (`apps/web/lib/charts/fonts.ts`), and nothing on this page changes them.

## Colours

All colours are variables in `apps/web/app/globals.css`. Tailwind knows them by the same names (`tailwind.config.ts`),
so a component writes `bg-surface` or `text-accent` and never a colour code. A test checks this
(`components/ui/__tests__/shared-look.test.ts`).

| Name | Use |
| --- | --- |
| `desk` | The space around the figure |
| `canvas`, `surface`, `surface-elevated` | Pages and panels, quiet areas inside them, and white paper: sheets, windows, buttons |
| `border`, `border-strong` | Lines between areas, and the edge of a field. The edge has a contrast of 3:1 to white |
| `text-primary`, `text-secondary` | Text, and explanations below it |
| `accent` (`-hover`, `-light`, `-subtle`) | The one main action, chosen things, links |
| `warning`, `error`, `success` (each with `-light`) | Something to fix, something that failed, something that worked |
| `sky`, `butter`, `coral`, `lilac` | Which role a table column has |

Tailwind cannot make these colours half transparent, so `bg-accent/50` does not work.

## Text

One font for the interface (Schibsted Grotesk) and one for data, such as table cells (`font-mono`). Sizes: `text-h1`, `text-h2`,
`text-sm`, `text-xs`, `text-caption`. Icons are line icons from Lucide. There are no emoji.

## Shared controls

Use the parts in `components/ui`: `Button`, `IconButton`, `ChoiceGroup`, `CustomSelect`, `Dialog`, `Tabs`, `Notice`, `Badge`,
and the class names in `field.ts` for input fields. They bring the keyboard behaviour and the names for screen readers.

## The list of papers

`/dashboard` shows each paper in one row: its title, journal and number of things to fix at the left, its figures at the right.
All figures use one scale (1.42 pixels for each millimetre), so their real sizes can be compared.

## The workspace

The editor and the page of a figure have the same frame (`components/workspace`):

- The figure stays in the middle, on a sheet of paper. Everything else comes and goes around it.
- The dock at the bottom opens the tools. Each tool also has one key: T table, X fixes, S settings, C caption, F focus, / go to.
  Escape goes one step back. The user can switch the single keys off.
- Focus hides everything except the figure. A press on a part of the figure then opens its settings beside it.
- A thin line connects two things that belong together: a table row and its mark, or a point to fix and its number.
- Numbers, rings and lines lie above the figure. They are never part of an exported file.
- The bar shows the way: Papers, then the figure, then the chart. The panel at the left shows the whole paper.
- Movement shows where a thing goes (`smoothly.ts`). It is off for people who asked their system for less movement.
