'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from '@/app/actions/auth';
import { SubmitButton } from '@/components/SubmitButton';
import { LinkPending } from '@/components/LinkPending';

type Item = { href: string; label: string };

// Floating "sticker" navbar used on every page.
// Public pages: wordmark + Login and Sign up (Log 2: both in the header of
// every public page). Signed-in areas: wordmark + the role's main links +
// Sign out; on phones the links live in the bottom tab bar (MobileTabs).
// The current page is marked with aria-current and a filled pill, so it is
// shown by shape and weight as well as colour.
// Left and right padding are equal at every breakpoint.
export function SiteHeader({ items, signedIn }: { items?: readonly Item[]; signedIn?: boolean }) {
  const path = usePathname();
  const on = (href: string) => path === href || path.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-4 sm:pt-4 md:px-6 md:pt-5">
      <div className="mx-auto flex max-w-[1284px] items-center justify-between gap-3 rounded-full border-2 border-ink bg-lav px-4 py-2 shadow-[4px_4px_0_#272331] sm:gap-6 sm:px-7 sm:py-2.5 md:px-9 md:py-3">
        <Link href="/" aria-label="ResearchConnect home"
          className="whitespace-nowrap font-logo text-[25px] leading-none sm:text-[32px] text-brand transition-transform hover:-rotate-2 md:text-[40px]">
          ResearchConnect
        </Link>

        {items && (
          <nav aria-label="Main" className="hidden items-center gap-2 md:flex">
            {items.map((i) => (
              <Link key={i.href} href={i.href} aria-current={on(i.href) ? 'page' : undefined}
                className={`nav-pill ${on(i.href) ? 'nav-pill-on' : ''}`}>
                {i.label}<LinkPending />
              </Link>
            ))}
          </nav>
        )}

        {signedIn ? (
          <form action={signOut}>
            <SubmitButton className="btn o sm pop !min-h-[44px] whitespace-nowrap !px-3 !text-[15px] sm:!px-4 sm:!text-[16px]">Sign out</SubmitButton>
          </form>
        ) : (
          <div className="flex items-center gap-1 sm:gap-3">
            <Link href="/login" aria-current={on('/login') ? 'page' : undefined}
              className={`nav-pill ${on('/login') ? 'nav-pill-on' : ''}`}>
              Login
            </Link>
            <Link href="/register" aria-current={on('/register') ? 'page' : undefined}
              className="btn p sm pop !min-h-[44px] whitespace-nowrap !px-3 !text-[15px] sm:!px-4 sm:!text-[16px]">
              Sign up
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
