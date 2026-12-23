# Figurism

Figurism turns research tables (CSV, TSV, PLINK `.ped`, `.ppro` family trees) into figures for scientific journals.
It is made for genomics and clinical research. Everything important happens in the browser, so research data does not leave the computer.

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
3. Create the tables: `pnpm db:generate` and `pnpm db:push`

### Python service (optional)

`apps/api` offers clustering, data profiles and figures drawn with Matplotlib. The web app does not use it yet.
It needs Python 3.12 or newer, and PNG export also needs the system library Cairo.

```bash
pip install -r apps/api/requirements.txt pytest httpx
pnpm dev:api      # http://localhost:8000/docs
```

## Check your changes

```bash
pnpm check        # lint, type check, tests and build of the web app
pnpm test:api     # tests of the Python service
```

On some Windows computers, `pnpm build` prints "Attempted to load @next/swc-win32-x64-msvc" and can then stop with
exit code 3221225477 or -1073741819 after the page list is already complete. Windows cannot load the fast compiler of
Next.js there, and Next.js uses a slower one. The build itself is complete; run the command again to get a clean exit.

## Where things are

| Path | Content |
| --- | --- |
| `apps/web/app` | Pages and server routes (Next.js 15 App Router) |
| `apps/web/components/charts` | One renderer per chart type, drawn with D3 |
| `apps/web/lib/charts` | Statistics and reading of values, without drawing |
| `apps/web/lib/parser` | File reading and column types |
| `apps/web/lib/pii` | Finds personal data in uploaded tables |
| `apps/web/lib/export` | SVG, PNG and PDF export |
| `apps/web/public/sample-data` | Example files, made by `generate_samples.py` |
| `apps/api` | Python service (FastAPI) |
| `templates` | One JSON file per chart type: which columns it needs and how to recognise them |
| `prisma` | Database tables |
| `PRD.md` | What the product should do |

`implementation_plan.md` and `design-system.md` describe older plans. Where they differ from `PRD.md` or the code, they are out of date.
The styles use Tailwind CSS 3.
