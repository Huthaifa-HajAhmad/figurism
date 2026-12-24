import { useState } from 'react';
import { useRouter } from 'next/navigation';

/** Asks before a link leaves the page while the figure has changes that are not saved. */
export function useLeaveGuard(isUnsaved: boolean) {
  const router = useRouter();
  const [target, setTarget] = useState<{ open: () => void } | null>(null);

  /** A function gives the address only when the user really leaves, for a page that has to be made first. */
  const open = (address: string | (() => string)) => {
    const go = () => router.push(typeof address === 'string' ? address : address());
    if (isUnsaved) setTarget({ open: go });
    else go();
  };

  /** Give it to an element around the links. It sees a click before the link does. */
  const checkClick = (event: React.MouseEvent) => {
    const link = event.target instanceof Element && event.target.closest('a[href]');
    // With one of these keys, the link opens in another tab and this page stays.
    if (!link || !isUnsaved || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    open(link.getAttribute('href')!);
  };

  const leave = () => {
    target?.open();
    setTarget(null);
  };

  return { isAsking: target !== null, open, checkClick, leave, stay: () => setTarget(null) };
}
