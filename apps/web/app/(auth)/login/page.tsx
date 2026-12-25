import Link from 'next/link';
import LoginButton from '@/components/auth/LoginButton';
import { LegalLinks } from '@/components/legal/LegalLinks';
import { isSignInAvailable } from '@/lib/auth';

// Read the sign-in settings when the page is opened, not when the app is built.
export const dynamic = 'force-dynamic';

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-desk p-4">
      <div className="bg-canvas max-w-md w-full rounded-lg p-8 flex flex-col items-center gap-6 text-center shadow-lg">
        <div>
          <h1 className="text-h1 font-semibold mb-2">Figurism</h1>
          <p className="text-text-secondary text-sm">Sign in to your account</p>
        </div>
        
        {isSignInAvailable ? (
          <LoginButton />
        ) : (
          <p className="text-xs text-text-secondary">
            Sign-in is not set up on this server. You can use Figurism as a guest: your figures are
            saved in this browser.
          </p>
        )}

        <Link href="/" className="text-accent text-sm font-medium hover:underline">
          Back to home
        </Link>
        <LegalLinks />
      </div>
    </main>
  );
}
