import type { Metadata, Viewport } from 'next';
import { Roboto, Gurajada } from 'next/font/google';
import { Suspense } from 'react';
import { NavProgress } from '@/components/NavProgress';
import './globals.css';

const roboto = Roboto({ subsets: ['latin'], weight: ['400', '500', '700', '900'], variable: '--font-roboto' });
const gurajada = Gurajada({ subsets: ['latin'], weight: '400', variable: '--font-gurajada' });

export const metadata: Metadata = {
  title: 'ResearchConnect',
  description: 'Find research studies you can take part in, and recruit the right participants.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: browser extensions (Grammarly, Scribe, PWA
    // helpers) add attributes to <html>/<body> before React loads. This only
    // silences attribute mismatches on these two tags, not on their children.
    <html lang="en" className={`${roboto.variable} ${gurajada.variable}`} suppressHydrationWarning>
      <body suppressHydrationWarning>
        {/* Top progress bar: instant feedback on every click. */}
        <Suspense><NavProgress /></Suspense>
        {children}
      </body>
    </html>
  );
}
