/**
 * Facts about the website that only its owner knows. Null means that a fact is still missing.
 * The pages then show the gap and say that they are drafts, so nobody can take an unfinished text for a finished one.
 */
export interface SiteDetails {
  /** The day of the last change of the legal pages, for example "3 February 2027". */
  lastChange: string | null;
  /** The person or institution that is responsible for the website. */
  operator: string | null;
  email: string | null;
  /** The country whose law applies. */
  country: string | null;
  /** Where people can complain about the use of their data. */
  authority: string | null;
  /** Why the law allows to process technical data, for example "legitimate interest, Article 6(1)(f) GDPR". */
  legalBasis: string | null;
  hostingCompany: string | null;
  /** How long the hosting company keeps technical data, for example "30 days". */
  hostingStorageTime: string | null;
  hostingCountries: string | null;
  /** The allowed wording depends on the country, so a person with legal knowledge must write it. */
  liability: string | null;
}

/** Needed only when users can sign in. */
export interface AccountDetails {
  databaseCompany: string | null;
  databaseCountry: string | null;
  /** How long a deleted account can stay in the backups, for example "30 days". */
  backupTime: string | null;
}

export const SITE_DETAILS: SiteDetails = {
  lastChange: '25 December 2026',
  operator: 'Huthaifa HajAhmad',
  email: 'huthaifa.haj.ahmad@gmail.com',
  country: 'Palestine',
  authority: 'Supervisory Authority for Trust Service Providers, Palestine',
  legalBasis: 'legitimate interest, Article 6 of Decree-Law No. 24 of 2026 on the Protection of Personal Data (Palestine)',
  hostingCompany: 'Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, USA',
  hostingStorageTime: null,
  hostingCountries: 'data centers around the world, usually near you, and in the United States and the European Economic Area',
  liability: null,
};

export const ACCOUNT_DETAILS: AccountDetails = {
  databaseCompany: null,
  databaseCountry: null,
  backupTime: null,
};

/** Set this to true after a person with legal knowledge has read both pages. */
export const IS_CHECKED_BY_LAWYER = false;
