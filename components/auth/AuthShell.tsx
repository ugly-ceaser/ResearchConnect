import Link from 'next/link';
import type { ReactNode } from 'react';
import { SiteHeader } from '@/components/SiteHeader';

// Shared frame for Register and Login, in the landing page's sticker style.
// Desktop: a lavender side panel next to the form card. Mobile: the form only,
// so it is the first thing on a small screen. The page's <h1> is the heading
// inside the form card, so it exists at every width; the panel headline is
// decorative copy shown on large screens only.
// The Back link goes to the landing page by default (Log Task 3 fix).

export function AuthShell({
  sticker, title, intro, aside, children, wide = false, backHref = '/', backLabel = 'Back',
}: {
  sticker: string;
  title: ReactNode;
  intro: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  wide?: boolean;
  /** Where Back goes; null hides the link (e.g. mid-flow on reset password). */
  backHref?: string | null;
  backLabel?: string;
}) {
  return (
    <>
      <SiteHeader />
      <main className="dot-grid auth min-h-[calc(100vh-72px)] overflow-x-clip">
        <div className="mx-auto max-w-[1220px] px-4 pb-24 pt-6 md:px-6 md:pt-10">
          {backHref && (
            <Link href={backHref} className="inline-flex items-center gap-2 text-[18px] font-bold text-brand hover:text-btn">
              <span aria-hidden>←</span> {backLabel}
            </Link>
          )}

          <div className={`${backHref ? 'mt-6' : 'mt-2'} grid items-start gap-8 lg:gap-12 ${wide ? 'lg:grid-cols-[.85fr_1.15fr]' : 'lg:grid-cols-2'}`}>
            <aside className="rise relative hidden rounded-card border-2 border-ink bg-lav p-7 shadow-[6px_6px_0_#272331] md:p-10 lg:sticky lg:top-28 lg:block">
              <span className="sticker rotate-[-3deg] bg-cream">{sticker}</span>
              <p className="mt-6 text-[clamp(42px,5.2vw,76px)] font-black leading-[.95] tracking-[-0.045em]">{title}</p>
              <div className="mt-5 max-w-[460px] text-[clamp(18px,1.6vw,21px)] leading-relaxed text-ink/85">{intro}</div>
              {aside && <div className="mt-8">{aside}</div>}
            </aside>

            <section className="rise pop-card bg-white p-6 sm:p-8 md:p-10" style={{ '--d': '120ms' } as React.CSSProperties}>
              {children}
            </section>
          </div>
        </div>
      </main>
    </>
  );
}

export function OrDivider() {
  return (
    <div className="my-7 flex items-center gap-4 text-[18px] font-bold text-muted before:h-0.5 before:flex-1 before:bg-ink/15 after:h-0.5 after:flex-1 after:bg-ink/15">
      or
    </div>
  );
}
