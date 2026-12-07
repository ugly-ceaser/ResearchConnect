'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LinkPending } from '@/components/LinkPending';

// Phone navigation for the signed-in areas: a floating capsule that matches
// the header. The current tab is a filled pill with aria-current, so it does
// not rely on colour alone.
export function MobileTabs({ items }: { items: readonly { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Main"
      className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-30 flex gap-1 rounded-full border-2 border-ink bg-white p-1.5 shadow-[4px_4px_0_#272331] md:hidden">
      {items.map((i) => {
        const on = path === i.href || path.startsWith(`${i.href}/`);
        return (
          <Link key={i.href} href={i.href} aria-current={on ? 'page' : undefined}
            className={`grid min-h-[48px] flex-1 place-items-center rounded-full px-1 text-[15px] font-bold transition-colors ${on ? 'bg-btn text-cream' : 'text-ink hover:bg-lav'}`}>
            <span className="inline-flex items-center">{i.label}<LinkPending /></span>
          </Link>
        );
      })}
    </nav>
  );
}
