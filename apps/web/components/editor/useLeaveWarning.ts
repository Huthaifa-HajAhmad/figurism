import { useEffect } from 'react';
import { FORGET_WORK } from '@/lib/figures/account-work';

const QUESTION = 'This figure has unsaved changes. Leave the editor without saving?\n\nThis browser keeps the changes, if it has space for them. You find them on the dashboard.';

/** The link of a click that would show another page in place of the editor. */
function findLeavingLink(event: MouseEvent): HTMLAnchorElement | null {
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
  const isNewTab = link?.target === '_blank' || event.ctrlKey || event.metaKey || event.shiftKey;
  // Before a link to another website, the browser itself asks ("beforeunload").
  return link && !isNewTab && !link.hasAttribute('download') && link.origin === window.location.origin ? link : null;
}

/** Asks before the user closes the page or follows a link. A web page cannot stop the back button, but the draft stays. */
export function useLeaveWarning(isUnsaved: boolean) {
  useEffect(() => {
    if (!isUnsaved) return;
    const askBeforeClosing = (event: BeforeUnloadEvent) => event.preventDefault();
    const askBeforeLink = (event: MouseEvent) => {
      if (!findLeavingLink(event) || window.confirm(QUESTION)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener('beforeunload', askBeforeClosing);
    // "true" lets this run before the router of the app sees the click.
    document.addEventListener('click', askBeforeLink, true);
    const stop = () => {
      window.removeEventListener('beforeunload', askBeforeClosing);
      document.removeEventListener('click', askBeforeLink, true);
      window.removeEventListener(FORGET_WORK, stop);
    };
    // After signing out, there is nothing left to keep.
    window.addEventListener(FORGET_WORK, stop);
    return stop;
  }, [isUnsaved]);
}
