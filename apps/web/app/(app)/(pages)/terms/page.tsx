import type { Metadata } from 'next';
import { Detail, LegalPage, Section } from '@/components/legal/LegalPage';
import { isSignInAvailable } from '@/lib/auth';
import { SITE_DETAILS } from '@/lib/legal/site-details';

export const metadata: Metadata = { title: 'Terms of use – Figurism' };

// Read the sign-in settings when the page is opened, not when the app is built.
export const dynamic = 'force-dynamic';

export default function TermsPage() {
  const { operator, email, country, liability } = SITE_DETAILS;
  return (
    <LegalPage title="Terms of use" details={[operator, email, country, liability]}>
      <Section title="1. What Figurism is">
        <p>Figurism is a free tool that turns research tables into figures. It is run by <Detail value={operator} name="person or institution" />.</p>
      </Section>
      <Section title="2. Research only">
        <p>Figurism is made for research and teaching. It is not a medical device. Do not use it to diagnose or treat patients, or to make decisions about the care of a person.</p>
      </Section>
      <Section title="3. Your data">
        <ul className="ml-5 list-disc space-y-2">
          <li>Your data and your figures belong to you, or to the people or institutions that gave them to you.</li>
          <li>Use only data that you are allowed to use. This includes consent, ethics approval and the rules of your institution.</li>
          <li>Do not load data that identifies people, unless you are allowed to and it is necessary. The automatic check does not find everything.</li>
        </ul>
      </Section>
      <Section title="4. Check your figures">
        <p>
          Figurism calculates statistics and suggests figures, tests and settings. Mistakes are possible. You are responsible for checking every figure,
          table and number before you publish it, and for following the rules of the journal.
        </p>
      </Section>
      <Section title="5. Keep your own copies">
        <p>
          {isSignInAvailable ? 'Without an account, saved figures and papers are only in your browser.' : 'Saved figures and papers are only in your browser.'} They
          are lost when you delete the website data or change to another device. Export your work and keep your original tables.
        </p>
      </Section>
      <Section title="6. No guarantee">
        <p>Figurism is provided as it is. We do not promise that it is free of errors or always available, and we can change or end it.</p>
      </Section>
      <Section title="7. Liability">
        <p><Detail value={liability} name="text about liability" /></p>
      </Section>
      <Section title="8. Law and changes">
        <p>The law of <Detail value={country} name="country" /> applies. We can change these terms. The date at the top shows the last change.</p>
      </Section>
      <Section title="9. Contact">
        <p><Detail value={email} name="contact address" /></p>
      </Section>
    </LegalPage>
  );
}
