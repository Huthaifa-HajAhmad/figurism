import Link from 'next/link';
import LoginButton from '@/components/auth/LoginButton';
import { isSignInAvailable } from '@/lib/auth';

// Read the sign-in settings when the page is opened, not when the app is built.
export const dynamic = 'force-dynamic';

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-canvas p-4">
      <div className="glass-panel max-w-md w-full rounded-xl p-8 flex flex-col items-center gap-6 text-center shadow-lg">
        <div>
          <h1 className="font-display text-h1 text-accent mb-2">Figurism</h1>
          <p className="text-text-secondary text-body">Sign in to your account</p>
        </div>
        
        {isSignInAvailable ? (
          <LoginButton />
        ) : (
          <p className="text-body-sm text-text-secondary">
            Sign-in is not set up on this server. You can use Figurism as a guest: your figures are
            saved in this browser.
          </p>
        )}

        <Link href="/" className="text-accent text-body-sm hover:underline mt-4">
          Back to home
        </Link>
      </div>
    </main>
  );
}
