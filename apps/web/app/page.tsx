import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center bg-canvas">
      <main className="max-w-3xl mx-auto flex flex-col items-center gap-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-accent-light text-accent rounded-full text-xs font-mono font-medium">
          🔬 Biomedical & Genomics Visualization Studio
        </div>
        <h1 className="font-display text-5xl md:text-6xl text-text-primary tracking-tight">
          Turn raw data into <span className="text-accent italic font-serif">publication-ready</span> figures.
        </h1>
        <p className="font-body text-xl text-text-secondary max-w-2xl leading-relaxed">
          AI-driven scientific visualization tailored for genomic medicine, rare disease phenotypes, and high-impact journals.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 mt-2">
          <Link 
            href="/upload" 
            className="bg-accent hover:bg-accent-hover text-text-inverse px-8 py-3.5 rounded-xl font-body font-medium shadow-md transition-all hover:-translate-y-0.5"
          >
            Start with Data →
          </Link>
          <Link 
            href="/templates" 
            className="border border-border bg-surface hover:bg-surface-elevated text-text-primary px-7 py-3.5 rounded-xl font-body font-medium transition-colors"
          >
            Explore 11 Templates
          </Link>
        </div>
      </main>
    </div>
  );
}
