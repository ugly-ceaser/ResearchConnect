'use client';
import { useSearchParams } from 'next/navigation';

// Shown when an email link could not be used (/auth/confirm redirects here
// with ?link=expired): links work once and expire after a while.
export function LinkNotice({ children }: { children: React.ReactNode }) {
  if (useSearchParams().get('link') !== 'expired') return null;
  return (
    <p role="alert" className="mb-7 rounded-ctl border-2 border-danger bg-white p-4 text-[17px] font-medium leading-snug shadow-[4px_4px_0_#C62828]">
      {children}
    </p>
  );
}
