import axe from 'axe-core';

/**
 * Checks a page against the accessibility rules of WCAG, level A and AA. Returns one line for every problem.
 * Colours are not checked, because jsdom does not calculate them.
 */
export async function findProblems(page: Element): Promise<string[]> {
  const { violations } = await axe.run(page, {
    runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    rules: { 'color-contrast': { enabled: false } },
  });
  return violations.flatMap(({ id, nodes }) => nodes.map(({ html }) => `${id}: ${html.slice(0, 160)}`));
}
