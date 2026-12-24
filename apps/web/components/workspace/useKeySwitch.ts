import { useEffect, useState } from 'react';

const STORAGE_KEY = 'figurism_single_keys_off';

/** Remembers in this browser if single keys open the tools. They are on until the user switches them off. */
export function useKeySwitch() {
  const [isOn, setIsOn] = useState(true);
  // The server does not know the choice, so the page reads it after the first drawing.
  useEffect(() => setIsOn(localStorage.getItem(STORAGE_KEY) === null), []);

  const change = (isNowOn: boolean) => {
    setIsOn(isNowOn);
    if (isNowOn) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, 'true');
  };
  return [isOn, change] as const;
}
