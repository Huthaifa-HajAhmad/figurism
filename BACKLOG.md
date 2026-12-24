# Backlog

Open work in the order it should be done. Remove an entry in the same commit that finishes it.

## Known bugs

1. `pnpm audit --prod` still lists problems in `zod` 3 and in tools that run only while the app is built (`postcss`, the Prisma
   command line). `zod` needs the step to version 4. The others wait for new versions of `next` and `prisma`.

2. The forest plot guesses the kind of effect: if all values are positive, it draws ratios with "no effect" at 1. For differences
   that are all positive, this line is wrong. The user needs a choice between ratio and difference.
3. The personal-data scan misses names in small letters in a column "Name", and columns with a date of death or diagnosis.
4. Before accounts go online: limit the size of a figure in `api-schema.ts`. A figure deleted on one computer also stays in the
   storage of other browsers and is listed there again, and copies stay in the browser after signing out.

## Features

5. Move the family tree to the shared chart helpers, and split its files above 300 lines (`canvasUtils.ts`, `SibshipGroup.tsx`,
   `NodeShape.tsx`).
6. Bar chart: read the error from a column, for tables that already hold means.

## Waiting for a decision or access

- Google sign-in keys and a PostgreSQL database, to test accounts and saving on the server.
- Text of the terms and privacy pages.
- Hosting.
- Personal data: should Figurism stop a figure from being saved to an account until the user has decided about the findings of the scan?
- AI features: they need user consent and a personal-data check on the server first.
- The `Tier` field in `prisma/schema.prisma`: `PRD.md` no longer has paid levels, but removing it changes the database.
- The font of the charts: `PRD.md` 9.2 asks for Arial or Times New Roman in most journals, but the charts use DM Sans and DM Serif Display.
