'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

// Confirms what just happened after a study or application action (X1).
// Server actions redirect with ?flash=...&hl=<id>; this shows the message, then removes
// those params from the address bar (history.replaceState: no reload, so the
// page can keep highlighting the study). Announced politely to screen readers.
const MESSAGES: Record<string, { title: string; body: string; link?: (id: string) => { href: string; label: string } }> = {
  published: {
    title: 'Study published',
    body: 'Students can now find it in Browse Studies.',
    link: (id) => ({ href: `/researcher/study/${id}`, label: 'View study' }),
  },
  draft: { title: 'Draft saved', body: 'Only you can see it. Finish it and publish when you’re ready.' },
  updated: { title: 'Changes saved', body: 'Students see the updated details straight away.' },
  closed: { title: 'Study closed', body: 'It no longer takes new applications. You can reopen it any time.' },
  reopened: { title: 'Study reopened', body: 'Students can find it and apply again.' },
  accepted: { title: 'Applicant accepted', body: 'They now see “Accepted” in My Applications. Contact them to arrange consent and a session.' },
  declined: { title: 'Applicant declined', body: 'They now see “Not selected”. You can change your decision any time.' },
  under_review: { title: 'Marked as under review', body: 'They now see “Under review”, so they know you’re looking.' },
};
const SHOW_MS = 7000;

export function FlashToast() {
  const params = useSearchParams();
  const [toast, setToast] = useState<{ key: string; id: string; n: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const key = params.get('flash');
    if (!key || !MESSAGES[key]) return;
    setToast((t) => ({ key, id: params.get('hl') ?? '', n: (t?.n ?? 0) + 1 }));
    const url = new URL(window.location.href);
    url.searchParams.delete('flash');
    url.searchParams.delete('hl');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  }, [params]);

  useEffect(() => {
    if (!toast) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), SHOW_MS);
    return () => clearTimeout(timer.current);
  }, [toast]);

  const m = toast ? MESSAGES[toast.key] : null;
  const link = m?.link && toast?.id ? m.link(toast.id) : null;

  return (
    <div role="status" aria-live="polite"
      className="pointer-events-none fixed inset-x-3 bottom-[calc(max(12px,env(safe-area-inset-bottom))+78px)] z-40 flex justify-center md:inset-x-auto md:bottom-6 md:right-6">
      {m && toast && (
        <div key={toast.n}
          className="toast-in pointer-events-auto relative w-full max-w-[420px] overflow-hidden rounded-[20px] border-2 border-ink bg-cream p-4 pr-12 shadow-[5px_5px_0_#272331]"
          onMouseEnter={() => clearTimeout(timer.current)}
          onMouseLeave={() => { timer.current = setTimeout(() => setToast(null), 2500); }}>
          <div className="flex gap-3">
            <span aria-hidden className="grid h-9 w-9 flex-none place-items-center rounded-full border-2 border-ink bg-btn text-[17px] font-black text-cream">✓</span>
            <div className="min-w-0">
              <p className="text-[18px] font-black leading-tight tracking-tight">{m.title}</p>
              <p className="mt-0.5 text-[15px] leading-snug text-ink/80">{m.body}</p>
              {link && (
                <Link href={link.href} className="mt-1.5 inline-block text-[15px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">
                  {link.label} →
                </Link>
              )}
            </div>
          </div>
          <button suppressHydrationWarning type="button" onClick={() => setToast(null)} aria-label="Dismiss message"
            className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full text-[17px] font-bold hover:bg-lav focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-brand">
            ✕
          </button>
          <span aria-hidden className="toast-timer absolute inset-x-0 bottom-0 h-1 bg-btn" style={{ '--t': `${SHOW_MS}ms` } as React.CSSProperties} />
        </div>
      )}
    </div>
  );
}
