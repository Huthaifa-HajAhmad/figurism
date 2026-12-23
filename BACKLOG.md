# Backlog

Open work in the order it should be done. Remove an entry in the same commit that finishes it.

## Known bugs

1. "Clustered Heatmap" in `PRD.md` promises grouping of similar rows, but `Heatmap.tsx` does not group anything yet.
2. In a window of about 1280 px, the left side of a wide figure is cut off in the editor and cannot be scrolled to.
3. `pnpm audit --prod` lists known security problems in `next`, `next-auth`, `papaparse` and packages that they bring along.
   Update them to the fixed versions before the app is put online.

## Features

4. Heatmap: hierarchical clustering with a tree drawing, and colours with a middle point for values below and above zero.
5. Kaplan-Meier: numbers at risk and the log-rank test, tested against published values.
6. Composer: one shared legend made from the real groups of the panels.
7. Accessibility: keyboard use of the assign dialog, names for icon buttons, visible focus, text alternatives for charts.
8. TIFF export, because many journals ask for it.
9. Move `RadarChart`, `CompositionBreakdown` and the family tree to the shared chart helpers. Split the files above 300 lines.
10. Bar chart: read the error from a column, for tables that already hold means.

## Waiting for a decision or access

- Remote repository, and automatic checks on every change.
- Google sign-in keys and a PostgreSQL database, to test accounts and saving on the server.
- Text of the terms and privacy pages.
- Hosting.
- AI features: they need user consent and a personal-data check on the server first.
- The `Tier` field in `prisma/schema.prisma`: `PRD.md` no longer has paid levels, but removing it changes the database.
