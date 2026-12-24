/** The browser shows the old picture until the new page is ready, but never longer than this. In milliseconds. */
const LONGEST_WAIT = 1500;
const PAUSE = 25;

const isReady = () => document.querySelector('.figure-parts svg[data-figure] text') !== null;

async function waitUntilReady() {
  const start = Date.now();
  while (!isReady() && Date.now() - start < LONGEST_WAIT) await new Promise((resolve) => setTimeout(resolve, PAUSE));
}

/** Opens the editor, and the pressed panel grows into its sheet. */
export function growIntoEditor(panel: HTMLElement, open: () => void) {
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return open();
  // Only one element can have a name. The whole page gives it to the panel.
  const page = panel.closest<HTMLElement>('[data-sheet]');
  if (page) page.style.viewTransitionName = 'none';
  panel.style.viewTransitionName = 'sheet';
  const { ready } = document.startViewTransition(() => {
    open();
    return waitUntilReady();
  });
  // The browser rejects `ready` when it cannot show the movement, for example in a hidden tab. That is no problem.
  ready.catch(() => {});
}
