# Backlog

Open work in the order it should be done. Remove an entry in the same commit that finishes it.

## Known bugs

1. "Clustered Heatmap" in `PRD.md` promises grouping of similar rows, but `Heatmap.tsx` does not group anything yet.
2. In a window of about 1280 px, the left side of a wide figure is cut off in the editor and cannot be scrolled to.
3. `pnpm audit --prod` lists known security problems in `next`, `next-auth`, `papaparse` and packages that they bring along.
   Update them to the fixed versions before the app is put online.

## Features

4. Bar chart: grouped bars and error bars. The page must say which error is shown (SD, SEM or CI) and from how many values.
5. Heatmap: hierarchical clustering with a tree drawing, and colours with a middle point for values below and above zero.
6. Kaplan-Meier: numbers at risk and the log-rank test, tested against published values.
7. Composer: one shared legend made from the real groups of the panels.
8. Accessibility: keyboard use of the assign dialog, names for icon buttons, visible focus, text alternatives for charts.
9. TIFF export, because many journals ask for it.
10. Move `RadarChart`, `CompositionBreakdown` and the family tree to the shared chart helpers. Split the files above 300 lines.

## Waiting for a decision or access

- Remote repository, and automatic checks on every change.
- Google sign-in keys and a PostgreSQL database, to test accounts and saving on the server.
- Text of the terms and privacy pages.
- Hosting.
- AI features: they need user consent and a personal-data check on the server first.
- The `Tier` field in `prisma/schema.prisma`: `PRD.md` no longer has paid levels, but removing it changes the database.
