# Backlog

Open work in the order it should be done. Remove an entry in the same commit that finishes it.

## Known bugs

1. `pnpm audit --prod` still lists problems in `zod` 3 and in tools that run only while the app is built (`postcss`, the Prisma
   command line). `zod` needs the step to version 4. The others wait for new versions of `next` and `prisma`.

2. The forest plot leaves out studies without an effect or a limit, and does not say so. Other charts write a note.
3. The personal-data scan misses names in small letters in a column "Name", and columns with a date of death or diagnosis.
4. Before accounts go online: limit the size of a figure in `api-schema.ts`. Add a function to delete an account. A figure deleted on one computer also stays in the
   storage of other browsers and is listed there again, and copies stay in the browser after signing out.

5. A radar chart with a legend is very small at one journal column (85 mm), because the legend stands next to it.

## Features

6. Move the family tree to the shared chart helpers, and split its files above 300 lines (`canvasUtils.ts`, `SibshipGroup.tsx`,
   `NodeShape.tsx`). Break long notes into lines: now the whole tree gets smaller to make room for them.
7. Bar chart: read the error from a column, for tables that already hold means.

## Waiting for a decision or access

- Google sign-in keys and a PostgreSQL database, to test accounts and saving on the server.
- The missing details of the terms and privacy pages. Drafts are in `docs/legal`. No launch is planned soon.
- Hosting.
- AI features: they need user consent and a personal-data check on the server first.
