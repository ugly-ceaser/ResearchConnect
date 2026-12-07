'use client';
import { useLinkStatus } from 'next/link';

// Put inside a <Link>. While that link's page is on its way, shows a small
// spinning ring next to the label, so it's clear which item was clicked.
// Only appears if the navigation takes more than a moment (CSS delay).
export function LinkPending({ className = '' }: { className?: string }) {
  const { pending } = useLinkStatus();
  return <span aria-hidden className={`link-pending ${pending ? 'is-pending' : ''} ${className}`} />;
}
