import type { Metadata } from 'next';
import { AccountPrivacy } from '@/components/legal/AccountPrivacy';
import { CookieTable } from '@/components/legal/CookieTable';
import { Detail, LegalPage, Section } from '@/components/legal/LegalPage';
import { isSignInAvailable } from '@/lib/auth';
import { ACCOUNT_DETAILS, SITE_DETAILS } from '@/lib/legal/site-details';

export const metadata: Metadata = { title: 'Privacy – Figurism' };

export default function PrivacyPage() {
  const { operator, email, authority, legalBasis, hostingCompany, hostingStorageTime, hostingCountries } = SITE_DETAILS;
  const details = [operator, email, authority, legalBasis, hostingCompany, hostingStorageTime, hostingCountries];
  return (
    <LegalPage title="Privacy" details={isSignInAvailable ? [...details, ...Object.values(ACCOUNT_DETAILS)] : details}>
      <Section title="Who is responsible">
        <p>
          <Detail value={operator} name="person or institution" /><br />
          Email: <Detail value={email} name="contact address" />
        </p>
      </Section>
      <Section title="Your research data">
        <p>Figurism reads your tables, calculates statistics, draws figures and creates export files in your browser. Without an account, your tables and figures are never sent to us.</p>
        <p>
          Your browser keeps your work on your own device: saved figures with their tables, papers with their titles, layouts and captions, and changes that you have
          not saved yet. It also remembers the names of columns that you chose by hand, but no values from them, and whether you switched off the keyboard shortcuts.
          Other people who use the same browser profile can see this work.
        </p>
        <p>You can delete figures, papers and unsaved changes on the page &quot;Your papers&quot;. Deleting the website data in your browser removes everything.</p>
        <p>
          On the same page you can download a backup file. It holds your papers, figures, tables and unsaved changes, and it is not encrypted: everyone who has
          the file can read them. Your browser makes the file on your device, and it also reads the file there when you open it. The file is never sent to us.
          Your browser remembers the names and dates of your backups, and which papers and figures are in them.
        </p>
        <p>
          If you turn on automatic snapshots, your browser writes such files into a folder that you choose, while Figurism is open. It remembers the folder,
          and it keeps the files of the last 30 days. They are not encrypted and not sent to us. If the folder belongs to a cloud service such as OneDrive or
          Google Drive, that service receives them. You can turn the snapshots off on the page &quot;Your papers&quot;. The files then stay in the folder until you delete them.
        </p>
        <p>
          Figurism looks for personal data in your tables and offers to remove it. This check also runs in your browser. It cannot find everything,
          so please remove data that identifies people before you load a table.
        </p>
      </Section>
      {isSignInAvailable && <AccountPrivacy />}
      <Section title="What the server receives">
        <p>
          Your browser requests pages, fonts and example files from our server, and asks it whether you are signed in. When you open a figure or a paper, it also
          sends the number that Figurism gave it, but not its content.
        </p>
        <p>
          Our hosting company, <Detail value={hostingCompany} name="hosting company with address" />, receives technical data with each request, such as the IP address
          (the number of your internet connection), the time, the page and the type of browser. This is needed to deliver and protect the website. The data is kept
          for <Detail value={hostingStorageTime} name="storage time" /> and processed in <Detail value={hostingCountries} name="countries" />.
        </p>
        <p>Legal basis: <Detail value={legalBasis} name="legal basis" /></p>
      </Section>
      <Section title="Cookies">
        <p>Cookies are small texts that a website stores in your browser. Figurism uses only technical ones, and no advertising, tracking or visitor statistics.</p>
        <CookieTable hasAccounts={isSignInAvailable} />
        <p>On a secure connection, the names start with <code className="font-mono text-xs">__Host-</code> or <code className="font-mono text-xs">__Secure-</code>.</p>
      </Section>
      <Section title="Your rights">
        <p>
          Depending on the law of your country, you can ask which data about you we hold, and ask us to correct or delete it. Write to the email address above.
          You can also complain to a data protection authority: <Detail value={authority} name="data protection authority" />.
        </p>
      </Section>
    </LegalPage>
  );
}
