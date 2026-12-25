# Figurism

Figurism turns research tables (Excel `.xlsx`, CSV, TSV, PLINK `.ped`, `.ppro` family trees) into figures for scientific journals.
It is made for genomics and clinical research. Parsing, statistics and exports happen in the browser. For guests, research data does not leave the computer. When a signed-in user saves a figure, its data is also stored in the server database, and so are the titles, layouts and captions of the user's papers.

## Start

You need Node.js 20 or newer and pnpm 9.

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

This is enough to load data, edit figures and export them. You work as a guest, and figures are saved in the browser.

### Accounts and server storage (optional)

1. Copy `.env.example` to `.env` and to `apps/web/.env.local`, and fill in the values.
2. Start the database: `docker-compose up -d db`
3. Create the tables: `pnpm db:migrate`. Run it again after every update of the code.
4. Build the app again (`pnpm build`) when you add or remove these values. The build decides whether people can sign in, and writes the login, privacy and terms pages for it.

A migration is a file with the steps that bring a database to the newest form, without losing the work in it. When you change `prisma/schema.prisma`,
run `pnpm db:change --name what-changed`. It writes the migration into `prisma/migrations`, and you commit it together with the change.
The tests of the server run all migrations in a real PostgreSQL that lives in memory, so they need no database.
A local database from before the first migration must be made again: `docker-compose down -v` deletes it with everything in it.

## Check your changes

```bash
pnpm check        # lint, type check, tests and build of the web app
```

On some Windows computers, `pnpm build` prints "Attempted to load @next/swc-win32-x64-msvc" and can then stop with
exit code 3221225477 or -1073741819 after the page list is already complete. Windows cannot load the fast compiler of
Next.js there, and Next.js uses a slower one. The build itself is complete; run the command again to get a clean exit.

## Put it online

The app runs on Cloudflare Workers, without accounts. `apps/web/wrangler.jsonc` holds the settings.
A build made on Windows does not start there, so GitHub builds it on Linux (`.github/workflows/cloudflare.yml`) and puts nothing online by itself.

```bash
gh run download --name cloudflare --dir apps/web/dist-cloudflare   # delete the old folder first, and choose the newest "Cloudflare build"
cd apps/web
pnpm try:cloudflare      # on this computer. It needs a file .dev.vars with AUTH_SECRET=...
pnpm deploy:cloudflare   # online
```

Before the first deploy, store a random `AUTH_SECRET` with `pnpm wrangler secret put AUTH_SECRET`. The app asks "who is signed in?" also without accounts, and that needs it.

## Where things are

| Path | Content |
| --- | --- |
| `apps/web/app` | Pages and server routes (Next.js 15 App Router) |
| `apps/web/components/workspace` | The frame around a figure: dock, panels, focus and "Go to" |
| `apps/web/components/library` | The start page: all papers, and "Unsorted" for the charts that are in no paper |
| `apps/web/components/papers`, `composer` | A paper with its list of figures, and one figure of several panels on a journal page |
| `apps/web/components/editor` | One chart with its table, fixes and settings |
| `apps/web/components/fixes` | The checks of a drawing and the list of what to fix |
| `apps/web/components/charts` | One renderer per chart type, drawn with D3 |
| `apps/web/lib/charts` | Statistics, reading of values, and what each chart type can do, without drawing |
| `apps/web/lib/parser` | File reading and column types |
| `apps/web/lib/figures`, `papers`, `storage` | Saving in the browser and on the server |
| `apps/web/lib/pii` | Finds personal data in uploaded tables |
| `apps/web/lib/export` | SVG, PNG, TIFF, PDF and PowerPoint export |
| `apps/web/public/sample-data` | Example files, made by `generate_samples.py` |
| `templates` | One JSON file per chart type: which columns it needs and how to recognise them |
| `prisma` | Database tables and their migrations |
| `PRD.md` | What the product should do |

`design-system.md` describes the look: colours, text, shared controls and the workspace.
The styles use Tailwind CSS 3.
