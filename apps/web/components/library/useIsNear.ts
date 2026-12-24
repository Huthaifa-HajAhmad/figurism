import { useEffect, useState, type RefObject } from 'react';

/** Turns true when the element comes near the visible part of the page, and then stays true. */
export function useIsNear(ref: RefObject<Element | null>): boolean {
  const [isNear, setIsNear] = useState(false);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return setIsNear(true);
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      setIsNear(true);
      observer.disconnect();
    }, { rootMargin: '400px' });
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [ref]);
  return isNear;
}
