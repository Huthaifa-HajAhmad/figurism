# Working on Figurism

Read `README.md` for the setup and the folder overview, and `PRD.md` for the product rules.

Plan and track work on the Kanvas board; follow `.agents/skills/kanvas/SKILL.md`. It holds the open bugs and the next features.
The board is in the repository: never put personal or research data in it.

## Commands

- `pnpm check`: lint, types, tests and build of the web app. Run it before you call a change finished.
- `pnpm --filter @figurism/web test <path>`: one part of the web tests.

Run `pnpm check` in the main folder, not in `apps/web`.

## Where state lives

- `components/editor/useFigureEditor.ts`: everything that belongs to a figure, with its undo history
  (`useFigureHistory.ts`). Every change goes through `change`. View settings such as zoom stay in the components.
- `stores/template-store.ts`: only what the user picked in the template gallery. The editor copies it once.
- `lib/papers/schema.ts`: a paper with its journal, its colors and its numbered figures. A panel holds only the id of its chart, never a table,
  so personal data has one place. "Unsorted" is not stored: it is every chart that no paper names (`findUnsorted`).
- `components/papers/usePaper.ts`: one open paper with its undo history. It saves itself after every change (`change`).
  `components/composer/useComposer.ts` changes one figure of it, and `composition.ts` (`layOutFigure`) finds everything that is needed to draw it.
- `components/papers/paper-suggestions.ts`: what could be missing in a paper (groups with different colors, panels with the same data, another figure from a table).
  It runs only when the user asks for it, and it only leads to a place. It never changes the paper.
- `lib/figures/types.ts`: a `ChartRecord` is a chart as it is stored and listed, without its table. A `SavedFigure` is a chart with its table.
  Lists must stay with records, because tables are large. `loadFigure` (`tables.ts`) or `useChartTables` (`components/papers`) adds the table where something is drawn.
- `lib/figures/tables.ts`: a table is stored once, also when several charts show it. Its id is the checksum of its content (`table-content.ts`), so a stored table never changes:
  another cell makes another table. In the browser, tables are in IndexedDB, the large storage (`lib/storage/table-store.ts`), and everything else is in localStorage,
  which is small but can be written while a page closes. Until IndexedDB has a table, its chart or draft holds it itself (`table`).
  `unused-tables.ts` removes a table when nothing shows it any more. Code that stores a table id in a new place must be added to `usedIds` there, or the table gets lost.
  Always store a table with `keepTableFor`. It writes the table and what points to it in one step, so that no other tab removes the table in between (`table-lock.ts`).
- `lib/storage/synced-list.ts`: saves figures and papers in the browser and, for signed-in users, on the server. The later change wins.
  Every change gets a time that is later than the version it changed, and the server keeps this time and never writes its own. So a slow upload cannot make an old version look new.
  What the server did not get is sent again when the list is opened. The browser sends a chart without its table first. The server answers 424 ("a part is missing") when it needs the table.
  Requests go through `askServer` (`ask-server.ts`), which gives up after some time.
- `components/editor/useNewerFigure.ts`: shows a version of the open chart from another tab or computer when nothing is unsaved, and asks before a save replaces it.
  A paper saves itself after every change, so there the last change wins without a question.
  `local-copies.ts` marks each copy in the browser with its account and whether the account has it. Copies of an account are removed when the user signs out.
- `lib/storage/current-user.ts`: the first account that a page knew owns all new work on that page. When another person signs in
  in another tab, `components/auth/AccountWatch.tsx` stores the last change for its owner and loads the page again. Work is never sent to an account
  that does not own it: each save names its account (`account-header.ts`), and the server refuses it when another person is signed in.
- `lib/figures/account-work.ts`: what an account would lose in this browser. Signing out sends two events: every open page that saves by itself
  must write a waiting change on `KEEP_WORK_NOW`, and must write nothing any more after `FORGET_WORK`. New code that stores work must also
  ask `isSavingStopped`. The other open tabs hear about signing out through `components/auth/sign-out-channel.ts`.
- `lib/templates/remembered-columns.ts`: names of columns that the user corrected, with their role in a chart. Only in this browser, and never a value of a table.
  It learns a column that the user chose by hand (`components/editor/useColumnMemory.ts`), when the figure is saved or exported. The list belongs to the account that was signed in. It fills open roles of a new figure, and never changes a choice or a saved figure. Signing out empties it.
- `lib/figures/drafts.ts`: unsaved work, only in this browser. `components/editor/useDraft.ts` writes it while the user edits,
  and `useOpenedFigure.ts` opens it again and knows whether something is unsaved.
- `lib/backup`: the backup file. `collect-work.ts` reads all work that the user may see, and `backup-file.ts` writes it into one compressed file with a version number.
  It never holds an account, an upload mark or remembered column names. Work that is stored in a new place must be added there, or backups leave it out.
  `read-backup.ts` checks the whole file before anything changes, `compare-work.ts` finds what is new or different, and `restore-work.ts` writes all of it or nothing.
  A new field of a chart or a paper must be added to the schemas that `backup-schema.ts` uses, or opening a backup drops it. Raise `BACKUP_VERSION` when an older app could not read the new files correctly.
  `backup-history.ts` remembers the files and which version of each paper and chart is in one. `work-status.ts` says from that where each item is saved, and when to suggest a backup.
- `lib/snapshots`: automatic backup files in a folder of the user (Chrome and Edge only). `components/snapshots/SnapshotKeeper.tsx` looks for changes while a page of the app is open.
  A good file must never be replaced by a worse one: the mark of the browser in the name (`snapshot-files.ts`) is lost together with the work, and an incomplete snapshot has its own name.
  The folder belongs to the person who chose it, and the work of nobody else goes there. Signing out forgets it.
- `lib/storage/open-work.ts`: which papers and charts are open in any tab (`useOpenMark`). Opening a backup does not replace them, because an open page would write over them.
- `components/workspace/workspace-view.ts`: what is open around the figure (table, side panel, focus). Undo does not change it.
- Charts draw only what they get as props. They never read a store.
- Code in `lib` and `stores` never imports from `components` or `app`. The lint check refuses it.

## Server

- Every route goes through `withUser` (`lib/api/with-user.ts`). It refuses guests before it reads anything, and also a page that belongs to another account.
- `lib/figures/server-figures.ts` and `lib/papers/server-papers.ts` hold the database steps. A chart and its table change together, in one transaction.
  Every transaction that writes starts with `waitForOtherWrites` (`lib/api/user-lock.ts`), so two requests of one user cannot disturb each other.
  A table belongs to one user. Nobody learns from an answer that another user has the same table.
- A change of `prisma/schema.prisma` needs a migration (`pnpm db:change`, see `README.md`).
- Tests of routes use a real PostgreSQL in memory (`test/database.ts`). Tests of the browser side use `test/account-server.ts`.

## Recognize and suggest

This is the core principle of the product (`PRD.md`, section 4): the app recognizes what the data is and suggests the next good step, and the user decides.

- For every new feature, ask what the app can recognize and suggest. Look at the values, not only at the column names.
- A suggestion gives its reason with facts from the user's table. One click accepts it, and undo takes it back.
- Never change data, or what a figure claims, without the user. When the facts do not fit one answer, ask or stay silent.
- Suggest a statistical test before any p-value is shown, and never because of a p-value.
- Suggestions are fixed rules in the browser, with tests on example tables. They do not call an AI service.
- `lib/charts/group-facts.ts` reads what a table says about groups: sizes, values far from the others, limits, and repeated subjects (`subjects.ts`).
  `lib/charts/suggest-test.ts` makes one suggestion or one question from these facts. It never sees a p-value. Where a fact only raises a doubt,
  it asks the user, because choosing a test with another test changes how often false results appear.
- `lib/templates/suggest-figures.ts` suggests figures. `table-facts.ts` finds the role of each column from its name and its values. `key-figures.ts` checks the values
  for figures that need certain columns, and `shape-figures.ts` finds general figures from the shape of the table (`grid-figures.ts` for one value per pair of names, `group-figures.ts` for groups). A new chart needs a rule in one of them,
  and a table in `__tests__/example-tables.ts`, which shows how often the first suggestion is right.
- `components/fixes/setting-suggestions.ts` suggests settings (order of names, log axis, single values) in the list of fixes. `lib/charts/natural-order.ts` finds
  the order of doses, stages, points in time and the control. `answerSuggestion` stores the id of an answered suggestion in the styles, so it does not come back.
  A fix is something that is wrong. A suggestion is not, so it has no number and does not count as open.
- `lib/charts/axis-names.ts` writes "tumor_volume_mm3" as "Tumor volume (mm³)". It gives nothing when a part of the name is not clear.
- `lib/charts/compared-groups.ts` reads the groups for the facts, for the tests and for the charts, so all three use the same values.

## Rules that protect the science

- Never show a value, group name, result or uncertainty that is not in the user's data. If a column is missing, say which one.
- An empty cell is not zero. Read cells with `readNumber` and `readLabel` from `lib/charts/values.ts`.
- Before review, test new code that reads a table with messy data: empty and "NA" cells, limits ("<0.5"), text in a number column, values below 0.001, a group with one row, a column with no name or named "constructor", and 100,000 rows.
- A limit such as "<0.001" is not an exact number. A chart with one mark for each value reads it with `readMeasurement` (`lib/charts/limits.ts`) and draws it at the limit.
  A chart that calculates (mean, box, area) leaves it out. Both say so in a note, as they do for every row that is left out (`lib/charts/left-out.ts`).
- `lib/pii/linked-columns.ts` finds columns that name the people of another column, such as the parents in a family table. Both get the same new numbers, and one decision counts for both.
- `lib/parser/cell-values.ts` reads the cells of text files. "007" stays text, and a number such as "1,234" is not changed until the decimal sign is clear or the user chooses it.
  "1.234" is read as a decimal number, and the upload page asks when it can also be a thousand (`findPossibleThousands`).
- `lib/parser/wide-table.ts` turns a table with one column for each group into one row for each value. The app offers it, and only the user does it.
- Statistics belong in `lib/charts/statistics.ts` (clustering in `clustering.ts`, tests between groups in `group-tests.ts`), with a test against known values. Renderers only draw.
- The user decides which statistical test a figure uses. A bracket stores only that it is calculated, never its p-value:
  `lib/charts/bracket-tests.ts` calculates it from the drawn values, and writes the test and the number of values as notes. Labels typed by hand are marked in the figure.
- Research data stays in the browser, with one exception: a signed-in user who saves a figure also stores its data on the server. The upload page looks for personal data (`lib/pii`) and offers to remove it. A guest can continue without a decision, but a figure goes to an account only after one (`isPersonalDataReviewed`).
  A family drawing keeps only the parts that a figure shows (`lib/parser/ppro-drawing.ts`).

## How charts work

- `templates/**/*.json` names the roles ("slots") of a chart and the column names that suggest them.
- `lib/templates/column-matching.ts` connects columns to slots. The result reaches a renderer as `config.mappings`.
- A renderer is a `draw` function that `useChart` calls. Margins, axes and titles come from `chart-frame.ts`, and legends from `chart-legend.ts`.
  Give the legend, and notes such as "2 values are left out", to `createFrame`, which makes room for them.
- Scatter plots and PCA/UMAP plots share `components/charts/point-cloud.ts`. A PCA plot draws coordinates that are in the table and calculates none.
  It shows the explained variance only from a column (`lib/charts/explained-variance.ts`).
- `lib/charts/enrichment.ts` reads the rows of a pathway enrichment, and also ratios such as "12/345". `side-names.ts` fits long names beside the rows.
- `lib/charts/oncoprint.ts` reads the changes of genes in samples. A sample without an entry is "not in the table" and never "unchanged",
  because many tables list only what was found. Only words such as "WT" say that a gene is unchanged.
- `lib/charts/overlaps.ts` counts the overlaps of lists for the UpSet plot. An entry counts once, in the exact combination of its lists.
  An entry with an unclear cell is left out, because its combination is not known.
- The rules of family trees are in `lib/pedigree` (places of people, clinical values). The drawing is in `components/charts/pedigree`. It is drawn by React in its own units. `pedigree/tree-geometry.ts` finds all lines, `pedigree/notes.ts` places the notes,
  and `pedigree/fit-tree.ts` fits the tree into the shared frame (`frame-layout.ts`) and keeps its text at the smallest size of the journal where the names leave room.
- Figures use only the two fonts in `lib/charts/fonts.ts`, because journals ask for them. An SVG file names its fonts and does not contain them.
- Sizes come from `lib/charts/resolve-dimensions.ts` in millimetres. Do not write pixel sizes of journals anywhere else.
- A renderer works in units, not in pixels: `lib/charts/print-scale.ts` says how large one unit is for each journal. Give new texts 10 to 12 units.
  Then they fit every journal, and `print-text-sizes.test.tsx` checks it for all charts. Every place that draws a chart must pass `journalPreset`.
- The exported element is the one with `data-figure`. Buttons contain SVG icons, so never select just `svg`.
- The text alternative of a chart comes from `lib/charts/describe-chart.ts`. `SvgCanvas` and `PedigreeCanvas` put it on the exported element,
  and `useChart` adds the notes of the figure, or the message that stands in place of the chart.
  When only the drawing knows which groups have room, as in an oncoprint, the `draw` function returns their names for this text.

- When each row has a mark of its own, connect them with `connectMarks` (`components/charts/row-marks.ts`). The table beside the
  figure and the list of fixes read this. Lines and names that the user can drag use `movable-parts.ts`.
  Both keep the connection outside of the drawing: never write it into the SVG, because it would be exported.
- `components/fixes`: `read-drawing.ts` measures the finished drawing, `checks.ts` decides what to fix. A new check needs a test
  and a way to repair the point. `components/composer/page-checks.ts` checks all panels of a figure, and
  `mark-explanations.ts` compares the marks in a drawing with the caption. Give a new kind of mark a class and an entry there.
- In a paper, a chart gets its size from its panel and its colors from the paper (`lib/color/paper-colors.ts`). Both are applied
  while drawing. The settings of the chart stay as the user made them.

To add a chart: add the JSON file and register it in `lib/templates/registry.ts`, add a line with what the chart can do to
`lib/charts/chart-kind.ts`, write the renderer, add it to `ChartRenderer.tsx` (the type check finds a missing one), and add example data in `lib/sample-data/template-defaults.ts`. The tests check that the example fills every slot.

## Table 1

`lib/table-one` describes the participants of a study. `suggest.ts` suggests the groups, the rows and mean or median, each with a reason,
`summarize.ts` calculates the table, and `small-counts.ts` names what can make a person recognisable. It hides nothing.

- Each row of the data counts as one participant. `findRepeats` warns when a participant has several rows.
- Percentages of entries leave out missing values. Words such as "NA" are missing (`entries.ts`).
- It shows no p-values. The table is not saved: the user exports it (`lib/export/docx.ts`, `table-text.ts`).

## Pages and controls

`design-system.md` describes the look. Ordinary pages with the top bar are in `app/(app)/(pages)`. The editor and the page of a figure use `components/workspace`.

- The server builds one finished page for all figures and one for all papers, because Cloudflare allows little computing time for each request.
  `next.config.ts` leads every address of a figure or paper to it, and the browser reads the address (`AddressedEditor.tsx`, `AddressedPaper.tsx`).
  The editor also writes the address itself (`useDraft.ts`, `save`). That must not start it again, or undo and the last change are lost.

- The privacy page describes what the app stores and sends (`app/(app)/(pages)/privacy`). When you change that, change the page too.
  The build decides whether there are accounts (`HAS_ACCOUNTS` in `next.config.ts`), so the page and the sign-in always agree.
  Facts that only the owner knows are in `lib/legal/site-details.ts`. Never invent one: a missing fact marks the page as a draft.
- Every field and icon button needs a name for screen readers. `app/(app)/__tests__/accessibility.test.tsx` checks all pages with axe-core.
- Use `components/ui/Dialog.tsx` and `components/ui/Tabs.tsx`: they bring the keyboard behaviour. Do not remove the focus outline.
