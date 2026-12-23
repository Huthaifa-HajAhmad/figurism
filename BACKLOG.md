# Backlog

Open work in the order it should be done. Remove an entry in the same commit that finishes it.

## Known bugs

1. In a window of about 1280 px, the left side of a wide figure is cut off in the editor and cannot be scrolled to.
2. `pnpm audit --prod` lists known security problems in `next`, `next-auth`, `papaparse` and packages that they bring along.
   Update them to the fixed versions before the app is put online.
3. Exported PNG files use other fonts than the screen, because the file does not contain the web fonts (DM Sans, DM Serif Display).

## Features

4. Accessibility: keyboard use of the assign dialog, names for icon buttons, visible focus, text alternatives for charts.
5. TIFF export, because many journals ask for it.
6. Move `RadarChart`, `CompositionBreakdown` and the family tree to the shared chart helpers. Split the files above 300 lines.
7. Bar chart: read the error from a column, for tables that already hold means.

## Waiting for a decision or access

- Remote repository, and automatic checks on every change.
- Google sign-in keys and a PostgreSQL database, to test accounts and saving on the server.
- Text of the terms and privacy pages.
- Hosting.
- AI features: they need user consent and a personal-data check on the server first.
- The `Tier` field in `prisma/schema.prisma`: `PRD.md` no longer has paid levels, but removing it changes the database.
