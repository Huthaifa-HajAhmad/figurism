import { useState } from 'react';
import { useRouter } from 'next/navigation';

/** Asks before a link leaves the page while the figure has changes that are not saved. */
export function useLeaveGuard(isUnsaved: boolean) {
  const router = useRouter();
  const [target, setTarget] = useState<string | null>(null);

  const open = (address: string) => (isUnsaved ? setTarget(address) : router.push(address));

  /** Give it to an element around the links. It sees a click before the link does. */
  const checkClick = (event: React.MouseEvent) => {
    const link = event.target instanceof Element && event.target.closest('a[href]');
    // With one of these keys, the link opens in another tab and this page stays.
    if (!link || !isUnsaved || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    setTarget(link.getAttribute('href'));
  };

  const leave = () => {
    if (target) router.push(target);
    setTarget(null);
  };

  return { isAsking: target !== null, open, checkClick, leave, stay: () => setTarget(null) };
}
