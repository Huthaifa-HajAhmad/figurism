import type { Metadata } from 'next';
import { Chivo_Mono, Schibsted_Grotesk } from 'next/font/google';
import AuthSessionProvider from '@/components/auth/SessionProvider';
import './globals.css';

const textFont = Schibsted_Grotesk({ subsets: ['latin'], variable: '--font-text' });

/** For values, column names and sizes. */
const dataFont = Chivo_Mono({ subsets: ['latin'], variable: '--font-data' });

export const metadata: Metadata = {
  title: 'Figurism',
  description: 'Turn raw data into publication-ready figures',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${textFont.variable} ${dataFont.variable}`}>
      <body className="bg-canvas text-text-primary antialiased min-h-screen">
        <AuthSessionProvider>
          {children}
        </AuthSessionProvider>
      </body>
    </html>
  );
}
