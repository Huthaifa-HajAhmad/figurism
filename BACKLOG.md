# Backlog

Open work in the order it should be done. Remove an entry in the same commit that finishes it.

## Known bugs

1. `pnpm audit --prod` still lists problems in `zod` 3 and in tools that run only while the app is built (`postcss`, the Prisma
   command line). `zod` needs the step to version 4. The others wait for new versions of `next` and `prisma`.

## Features

2. Move the family tree to the shared chart helpers, and split its files above 300 lines (`canvasUtils.ts`, `SibshipGroup.tsx`,
   `NodeShape.tsx`).
3. Bar chart: read the error from a column, for tables that already hold means.

## Waiting for a decision or access

- Remote repository, and automatic checks on every change.
- Google sign-in keys and a PostgreSQL database, to test accounts and saving on the server.
- Text of the terms and privacy pages.
- Hosting.
- AI features: they need user consent and a personal-data check on the server first.
- The `Tier` field in `prisma/schema.prisma`: `PRD.md` no longer has paid levels, but removing it changes the database.
- The font of the charts: `PRD.md` 9.2 asks for Arial or Times New Roman in most journals, but the charts use DM Sans and DM Serif Display.
