# Backlog

Open work in the order it should be done. Remove an entry in the same commit that finishes it.

## Known bugs

1. "Clustered Heatmap" in `PRD.md` promises grouping of similar rows, but `Heatmap.tsx` does not group anything yet.
2. Changing the chart type keeps the annotations of the old chart (`components/editor/useFigureEditor.ts`), and the
   bracket form keeps groups that the new data does not have (`tabs/annotations/BracketPanel.tsx`).
3. A top row without a label gets a pin named "null" or "undefined" (`components/editor/annotation-factory.ts`).
4. The symbol size slider of the family tree shows 32, but the chart draws 44 until the slider moves
   (`components/editor/tabs/MarksTab.tsx`, `renderers/PedigreeTree.tsx`).
5. Only the first 50 features can be pinned by hand, and the page does not say so (`tabs/annotations/PinPanel.tsx`).
6. Composer: panels hidden by a smaller layout are still counted and offered for caption notes
   (`sidebar/PanelListSection.tsx`, `CaptionDrawer.tsx`).
7. Composer: when saved figures cannot be loaded, the dialog says that there are none (`AssignPanelDialog.tsx`).
8. Composer: the "copied" mark also appears when copying failed, and a second copy loses it early (`CaptionDrawer.tsx`).
9. Composition breakdown counts an empty or unreadable value as 0 (`renderers/CompositionBreakdown.tsx`).
10. Family trees wider than 680 px draw larger labels, but the space for labels is computed for the normal size
    (`computeLabelBelowHeight` in `pedigree/canvasUtils.ts`).
11. A page asks for a file that does not exist (404), probably the site icon.

## Features

1. Undo and redo in the editor. The figure state is in `useFigureEditor`; title and column choices are in the template store.
2. Excel files (`.xlsx`) as input, read in the browser.
3. Bar chart: grouped bars and error bars. The page must say which error is shown (SD, SEM or CI) and from how many values.
4. Heatmap: hierarchical clustering with a tree drawing, and colours with a middle point for values below and above zero.
5. Kaplan-Meier: numbers at risk and the log-rank test, tested against published values.
6. Composer: one shared legend made from the real groups of the panels.
7. Accessibility: keyboard use of the assign dialog, names for icon buttons, visible focus, text alternatives for charts.
8. TIFF export, because many journals ask for it.
9. Move `RadarChart`, `CompositionBreakdown` and the family tree to the shared chart helpers. Split the files above 300 lines.

## Waiting for a decision or access

- Remote repository, and automatic checks on every change.
- Google sign-in keys and a PostgreSQL database, to test accounts and saving on the server.
- Text of the terms and privacy pages.
- Hosting.
- AI features: they need user consent and a personal-data check on the server first.
- The `Tier` field in `prisma/schema.prisma`: `PRD.md` no longer has paid levels, but removing it changes the database.
