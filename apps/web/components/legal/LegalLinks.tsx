import Link from 'next/link';

const LINK = 'text-sm text-text-secondary hover:text-text-primary hover:underline';

export function LegalLinks() {
  return (
    <nav aria-label="Legal" className="flex justify-center gap-5">
      <Link href="/privacy" className={LINK}>Privacy</Link>
      <Link href="/terms" className={LINK}>Terms of use</Link>
    </nav>
  );
}
