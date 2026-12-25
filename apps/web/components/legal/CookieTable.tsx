interface Cookie {
  name: string;
  purpose: string;
  ends: string;
}

const ALWAYS: Cookie[] = [
  { name: 'authjs.csrf-token', purpose: 'Protects the sign-in form against misuse by other websites', ends: 'When you close the browser' },
  { name: 'authjs.callback-url', purpose: 'Remembers the page to return to after signing in', ends: 'When you close the browser' },
];

const WITH_ACCOUNTS: Cookie[] = [
  { name: 'authjs.session-token', purpose: 'Keeps you signed in', ends: '30 days after your last visit, or when you sign out' },
  { name: 'authjs.pkce.code_verifier', purpose: 'Protects the sign-in with Google', ends: 'After signing in, at the latest after 15 minutes' },
];

export function CookieTable({ hasAccounts }: { hasAccounts: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-border-strong text-text-primary">
            {['Name', 'Purpose', 'Ends'].map((title) => <th key={title} scope="col" className="py-2 pr-4 font-semibold">{title}</th>)}
          </tr>
        </thead>
        <tbody>
          {[...ALWAYS, ...(hasAccounts ? WITH_ACCOUNTS : [])].map(({ name, purpose, ends }) => (
            <tr key={name} className="border-b border-border align-top">
              <td className="py-2 pr-4 font-mono text-xs">{name}</td>
              <td className="py-2 pr-4">{purpose}</td>
              <td className="py-2">{ends}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
