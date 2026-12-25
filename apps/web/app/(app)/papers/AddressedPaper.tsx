'use client';

import { usePathname } from 'next/navigation';
import { PaperPage } from '@/components/papers/PaperPage';

/** Opens the figure of the address "/papers/<paper>/<figure>". */
export function AddressedPaper() {
  const [, , paperId, figureId] = usePathname().split('/');
  // With another key, React starts the page again and nothing of the last paper stays.
  return <PaperPage key={paperId} paperId={paperId} figureId={figureId} />;
}
