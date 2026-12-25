/**
 * Names the account that sent work belongs to. The session cookie is shared by all tabs, so another person can be
 * signed in when a request arrives. The server then refuses the work.
 */
export const ACCOUNT_HEADER = 'x-figurism-account';
