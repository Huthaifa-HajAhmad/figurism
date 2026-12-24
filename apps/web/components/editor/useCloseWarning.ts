import { useEffect } from 'react';
import { FORGET_WORK } from '@/lib/figures/account-work';

/** Lets the browser ask before the user closes or reloads a page with unsaved changes. Links inside the app are checked by `useLeaveGuard.ts`. */
export function useCloseWarning(isUnsaved: boolean) {
  useEffect(() => {
    if (!isUnsaved) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    const stop = () => {
      window.removeEventListener('beforeunload', ask);
      window.removeEventListener(FORGET_WORK, stop);
    };
    // After signing out, there is nothing left to keep.
    window.addEventListener(FORGET_WORK, stop);
    return stop;
  }, [isUnsaved]);
}
