import { useEffect } from 'react';

/** Lets the browser ask before the user closes or reloads a page with unsaved changes. Links inside the app are checked by `useLeaveGuard.ts`. */
export function useCloseWarning(isUnsaved: boolean) {
  useEffect(() => {
    if (!isUnsaved) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [isUnsaved]);
}
