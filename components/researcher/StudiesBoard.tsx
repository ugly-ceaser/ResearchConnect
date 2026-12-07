'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { StudyCard, type CardData } from './StudyCard';

// My Studies tabs and cards. The server sends every study once; switching
// between All / Published / Draft / Closed only changes which of them are
// shown, so it happens here in the browser with no trip to the server.
// The tab still lives in the address bar (?tab=Published): history.pushState
// is picked up by Next's router, so useSearchParams, Back/Forward, refresh,
// shared links and the redirects after an action all keep working.

const TABS = ['All', 'Published', 'Draft', 'Closed'] as const;
type Tab = (typeof TABS)[number];
const EMPTY: Record<Tab, string> = {
  All: 'Create your first study and it will appear here.',
  Published: 'Studies you publish appear here. Students can find them in Browse Studies.',
  Draft: 'Save a study as a draft to finish it later.',
  Closed: 'Studies you close appear here. You can reopen them any time.',
};

const asTab = (t?: string | null): Tab => ((TABS as readonly string[]).includes(t ?? '') ? (t as Tab) : 'All');
const hrefFor = (t: Tab) => (t === 'All' ? '/researcher/studies' : `/researcher/studies?tab=${t}`);
const inTab = (t: Tab, c: Omit<CardData, 'back'>) => t === 'All' || c.study.status === t.toLowerCase();

export function StudiesBoard({ cards }: { cards: Omit<CardData, 'back'>[] }) {
  const tab = asTab(useSearchParams().get('tab'));
  const shown = cards.filter((c) => inTab(tab, c));
  const back = hrefFor(tab);

  const pick = (e: React.MouseEvent<HTMLAnchorElement>, t: Tab) => {
    // Let new-tab / new-window clicks behave like normal links.
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (t !== tab) window.history.pushState(null, '', hrefFor(t));
  };

  return (
    <>
      <nav aria-label="Filter studies by status" className="rise -mx-4 mt-8 overflow-x-auto px-4 pb-2" style={{ '--d': '120ms' } as React.CSSProperties}>
        <ul className="flex w-max gap-2 rounded-full border-2 border-ink bg-white p-1.5 shadow-[4px_4px_0_#272331]">
          {TABS.map((t) => {
            const n = cards.filter((c) => inTab(t, c)).length;
            const on = tab === t;
            return (
              <li key={t}>
                <a href={hrefFor(t)} onClick={(e) => pick(e, t)} aria-current={on ? 'page' : undefined}
                  className={`nav-pill ${on ? 'nav-pill-on' : ''}`}>
                  {t}
                  <span className={`ml-2 grid min-w-6 place-items-center rounded-full px-1.5 text-[13px] ${on ? 'bg-cream text-ink' : 'bg-lav'}`}>{n}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Tells screen-reader users the list changed, since the page itself doesn't reload. */}
      <p role="status" className="sr-only">{`Showing ${shown.length} ${tab === 'All' ? '' : `${tab.toLowerCase()} `}${shown.length === 1 ? 'study' : 'studies'}`}</p>

      {shown.length === 0 ? (
        <div key={tab} className="rise mt-8 rounded-card border-2 border-dashed border-ink/35 bg-white/70 px-6 py-14 text-center">
          <p className="text-[26px] font-black tracking-tight">No {tab === 'All' ? '' : `${tab.toLowerCase()} `}studies yet</p>
          <p className="mx-auto mt-2 max-w-[460px] text-[17px] text-muted">{EMPTY[tab]}</p>
          <Link href="/researcher/create" className="btn p sm pop mt-6">Create Study</Link>
        </div>
      ) : (
        <ul className="mt-8 grid gap-6 lg:grid-cols-2 lg:items-start">
          {shown.map((c, i) => (
            <li key={c.study.id} className="rise" style={{ '--d': `${160 + Math.min(i, 6) * 50}ms` } as React.CSSProperties}>
              <StudyCard {...c} back={back} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
