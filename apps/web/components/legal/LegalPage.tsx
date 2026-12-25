import React from 'react';
import { Notice } from '@/components/ui/Notice';
import { IS_CHECKED_BY_LAWYER, SITE_DETAILS } from '@/lib/legal/site-details';

/** A fact about the website, or a clear gap while it is missing. */
export function Detail({ value, name }: { value: string | null; name: string }) {
  return value ?? <mark className="rounded-sm bg-warning-light px-1 text-warning">[missing: {name}]</mark>;
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 space-y-3 text-text-secondary">
      <h2 className="text-h2 font-semibold text-text-primary">{title}</h2>
      {children}
    </section>
  );
}

interface LegalPageProps {
  title: string;
  /** The facts that this page shows. While one of them is missing, the page is a draft. */
  details: (string | null)[];
  children: React.ReactNode;
}

export function LegalPage({ title, details, children }: LegalPageProps) {
  const isDraft = !IS_CHECKED_BY_LAWYER || [SITE_DETAILS.lastChange, ...details].includes(null);
  return (
    <article className="mx-auto max-w-3xl px-5 pb-16 pt-9">
      <h1 className="text-h1 font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-text-secondary">Last change: <Detail value={SITE_DETAILS.lastChange} name="date" /></p>
      {isDraft && <Notice tone="warning" className="mt-5">This page is a draft. It is not complete or not checked yet, so it is not valid.</Notice>}
      {children}
    </article>
  );
}
