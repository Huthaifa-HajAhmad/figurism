import Link from 'next/link';
import { LegalLinks } from '@/components/legal/LegalLinks';
import { buttonClass } from '@/components/ui/Button';

export default function LandingPage() {
  return (
    <main className="min-h-screen max-w-3xl mx-auto flex flex-col items-center justify-center gap-6 p-8 text-center">
      <p className="text-lg font-semibold text-accent">Figurism</p>
      <h1 className="text-5xl md:text-6xl font-semibold leading-[1.05]">
        Turn raw data into publication-ready figures.
      </h1>
      <p className="text-lg text-text-secondary max-w-2xl">
        Scientific visualization tailored for genomic medicine, rare disease phenotypes, and high-impact journals.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
        <Link href="/upload" className={buttonClass('primary', 'md')}>Start with Data</Link>
        <Link href="/templates" className={buttonClass('secondary', 'md')}>Explore Templates</Link>
      </div>
      <LegalLinks />
    </main>
  );
}
