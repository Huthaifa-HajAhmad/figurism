import { ACCOUNT_DETAILS } from '@/lib/legal/site-details';
import { Detail, Section } from './LegalPage';

/** What happens to the data of people who sign in. The page shows it only when the server has accounts. */
export function AccountPrivacy() {
  const { databaseCompany, databaseCountry, backupTime } = ACCOUNT_DETAILS;
  return (
    <Section title="When you sign in">
      <p>
        You can use Figurism without an account. When you sign in with Google, we receive your name, your email address, the address of your
        profile picture, your Google account number and technical sign-in data. Your browser loads the picture from Google.
      </p>
      <p>
        When you save a figure while you are signed in, its title, settings, labels and table, and the name of the file that the table came from,
        are also stored on our server. If Figurism found personal data in the table, you must first decide whether to remove it. Your papers are
        stored there too, after every change. Your browser asks the server for this work when you open it, also on another device. Unsaved changes
        and the names of columns that you chose are never sent to us.
      </p>
      <p>
        The database is run by <Detail value={databaseCompany} name="database company" /> in <Detail value={databaseCountry} name="country of the database" />.
        Your data stays there until you delete it or your account.
      </p>
      <p>
        To delete your account, open the menu with your name and choose &quot;Delete account&quot;. This deletes your profile and sign-in data and all figures,
        tables and papers of the account on our server, and the work of the account in this browser. Copies in our backups are deleted
        after <Detail value={backupTime} name="storage time of backups" />. Google keeps your permission for Figurism until you remove it in your Google account.
      </p>
      <p>
        When you sign out, the work of your account and all remembered column names are removed from this browser. Figures and papers that you made
        without an account stay.
      </p>
    </Section>
  );
}
