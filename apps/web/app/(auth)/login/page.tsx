import Link from 'next/link';
import LoginButton from '@/components/auth/LoginButton';

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas p-4">
      <div className="glass-panel max-w-md w-full rounded-xl p-8 flex flex-col items-center gap-6 text-center shadow-lg">
        <div>
          <h1 className="font-display text-h1 text-accent mb-2">Figurism</h1>
          <p className="text-text-secondary text-body">Sign in to your account</p>
        </div>
        
        <LoginButton />

        <p className="text-caption text-text-tertiary mt-4">
          By signing in, you agree to our Terms of Service and Privacy Policy.
        </p>
        <Link href="/" className="text-accent text-body-sm hover:underline mt-4">
          Back to home
        </Link>
      </div>
    </div>
  );
}
