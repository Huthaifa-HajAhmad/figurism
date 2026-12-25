import { LoadingPaper } from '@/components/papers/PaperPage';
import { InBrowser } from '@/components/ui/InBrowser';
import { AddressedPaper } from './AddressedPaper';

/** One finished page for all papers: next.config.ts leads "/papers/<paper>/<figure>" here. */
export default function PaperFigurePage() {
  return <InBrowser fallback={<LoadingPaper />}><AddressedPaper /></InBrowser>;
}
