'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { deadlineStatus } from '@/lib/studies';
import { STUDY_TYPES, SUBJECTS } from '@/lib/validation';
import { FORMAT_LABEL, PARTICIPANT_STATUS, STATUS_CLASS, type ApplicationStatus, type Study, type StudyFormat } from '@/lib/types';

// Browse Studies (US04, US05): the participant's home page, in the same
// sticker design as the researcher pages: greeting + key link, a search and
// filter panel, then study cards.
// Every open study arrives from the server once. Search and filters only
// change which are shown, so they work instantly; the choices are kept in the
// address bar (?q=&subject=&type=&format=&time=) so refresh, Back and shared
// links still show the same results.

type Key = 'subject' | 'type' | 'format' | 'time';
const TIMES = [
  { v: 'short', label: 'Up to 20 min', test: (m: number) => m <= 20 },
  { v: 'mid', label: '21–40 min', test: (m: number) => m > 20 && m <= 40 },
  { v: 'long', label: 'Over 40 min', test: (m: number) => m > 40 },
];
const GROUPS: { key: Key; label: string; options: { v: string; label: string }[] }[] = [
  { key: 'subject', label: 'Subject', options: SUBJECTS.map((s) => ({ v: s, label: s })) },
  { key: 'type', label: 'Study type', options: STUDY_TYPES.map((s) => ({ v: s, label: s })) },
  { key: 'format', label: 'Format', options: (Object.keys(FORMAT_LABEL) as StudyFormat[]).map((k) => ({ v: k, label: FORMAT_LABEL[k] })) },
  { key: 'time', label: 'Time', options: TIMES.map(({ v, label }) => ({ v, label })) },
];

/** Keep the address bar in step (for refresh, Back and shared links) without
 * a page load. The filters themselves live in React state, so the page
 * never depends on the router noticing this change. `null` (not the current
 * history state) lets Next's router copy its own state across. */
function writeUrl(next: Partial<Record<Key | 'q', string>>) {
  const p = new URLSearchParams(window.location.search);
  for (const [k, v] of Object.entries(next)) (v ? p.set(k, v) : p.delete(k));
  const s = p.toString();
  window.history.replaceState(null, '', s ? `${window.location.pathname}?${s}` : window.location.pathname);
}
const NO_FILTERS: Record<Key, string> = { subject: '', type: '', format: '', time: '' };

export function BrowseView({ studies, failed, applied, firstName, subject: mine, today, hour }: {
  studies: Study[]; failed: boolean; applied: Record<string, ApplicationStatus>;
  firstName: string; subject: string; today: string; hour: number;
}) {
  const params = useSearchParams();
  // Filters start from the address bar (refresh, shared links), then live in
  // state: a click highlights the chip and filters the list at once.
  const [f, setF] = useState<Record<Key, string>>(() => ({
    subject: params.get('subject') ?? '',
    type: params.get('type') ?? '',
    format: params.get('format') ?? '',
    time: params.get('time') ?? '',
  }));
  const setFilter = (k: Key, v: string) => { setF((cur) => ({ ...cur, [k]: v })); writeUrl({ [k]: v }); };
  // The search box is local state too (so typing never lags); the address
  // bar catches up a moment after typing stops.
  const [q, setQ] = useState(params.get('q') ?? '');
  // Filter panel: null = not measured yet, so CSS decides (closed on phones,
  // open on desktop); after mount it follows the screen size, then the button.
  const [open, setOpen] = useState<boolean | null>(null);
  useEffect(() => { setOpen(window.matchMedia('(min-width: 768px)').matches); }, []);
  useEffect(() => {
    const t = setTimeout(() => writeUrl({ q: q.trim() }), 300);
    return () => clearTimeout(t);
  }, [q]);

  const needle = q.trim().toLowerCase();
  const time = TIMES.find((t) => t.v === f.time);
  const shown = studies.filter((s) =>
    (!needle || [s.title, s.description, s.department, s.study_type, ...(s.eligibility ?? [])].join(' ').toLowerCase().includes(needle))
    && (!f.subject || s.department === f.subject)
    && (!f.type || s.study_type === f.type)
    && (!f.format || s.format === f.format)
    && (!time || (s.duration_minutes != null && time.test(s.duration_minutes))));

  const active = GROUPS.filter((g) => f[g.key]).length;
  const filtered = Boolean(needle) || active > 0;
  const clearAll = () => { setQ(''); setF(NO_FILTERS); writeUrl({ q: '', ...NO_FILTERS }); };
  const chosen = GROUPS.flatMap((g) => {
    const o = g.options.find((x) => x.v === f[g.key]);
    return o ? [{ key: g.key, group: g.label, label: o.label }] : [];
  });

  const appCount = Object.keys(applied).length;
  const accepted = Object.values(applied).filter((s) => s === 'accepted').length;
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <main className="dot-grid min-h-screen">
      <div className="mx-auto max-w-[1284px] px-4 pb-32 pt-8 md:px-6 md:pt-12">
        {/* Greeting + a shortcut to their applications */}
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="rise">
            <span className="sticker rotate-[-2deg] bg-cream">Participant</span>
            <h1 className="mt-4 text-[clamp(36px,4.6vw,64px)] font-black leading-[1] tracking-[-0.04em]">
              {greet}{firstName ? <>, <span className="text-brand">{firstName}</span></> : null}!
            </h1>
            <p className="mt-3 text-[clamp(18px,1.6vw,21px)] text-ink/80">Find research you can take part in and see if you qualify.</p>
          </div>
          <Link href="/participant/applications" style={{ '--d': '80ms' } as React.CSSProperties}
            className="rise group flex items-center gap-3 rounded-full border-2 border-ink bg-white py-2 pl-2 pr-5 shadow-[4px_4px_0_#272331] transition-[transform,box-shadow] duration-200 hover:-translate-x-px hover:-translate-y-px hover:shadow-[6px_6px_0_#272331]">
            <span aria-hidden className="grid h-11 w-11 place-items-center rounded-full border-2 border-ink bg-lav text-[19px] font-black">{appCount}</span>
            <span className="leading-tight">
              <span className="block text-[14px] font-bold text-muted">My applications</span>
              <span className="block text-[18px] font-black tracking-tight group-hover:text-brand">
                {appCount === 0 ? 'None yet' : accepted > 0 ? `${accepted} accepted` : `${appCount} sent`} <span aria-hidden>→</span>
              </span>
            </span>
          </Link>
        </div>

        {/* Search and filters */}
        <section aria-label="Search and filter studies" className="rise pop-card mt-10 bg-white p-4 sm:p-5 md:p-7" style={{ '--d': '120ms' } as React.CSSProperties}>
          <form role="search" onSubmit={(e) => e.preventDefault()} className="flex gap-3">
            <div className="relative min-w-0 flex-1">
              <span aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-muted">⌕</span>
              <input suppressHydrationWarning type="text" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)}
                aria-label="Search studies by keyword" placeholder="Search by keyword, e.g. sleep, memory, survey"
                className="input !min-h-[56px] rounded-full border-2 !pl-11 !pr-12 !text-[18px] focus-visible:border-brand focus-visible:shadow-[4px_4px_0_#8649D2] focus-visible:outline-none" />
              {q && (
                <button suppressHydrationWarning type="button" onClick={() => setQ('')} aria-label="Clear search"
                  className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full text-[18px] font-bold hover:bg-lav">✕</button>
              )}
            </div>
            <button suppressHydrationWarning type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open ?? undefined} aria-controls="filters"
              className={`btn pop flex-none !min-h-[56px] !px-4 !text-[17px] sm:!px-5 ${open ? 'l' : 'o'}`}>
              <span aria-hidden className="mr-2 text-[18px] leading-none">⚙</span>Filters
              {active > 0 && <span className="ml-2 grid min-w-6 place-items-center rounded-full bg-btn px-1.5 text-[13px] text-cream">{active}<span className="sr-only"> active</span></span>}
              <span aria-hidden className={`ml-2 hidden text-[14px] transition-transform duration-200 sm:inline ${open ? 'rotate-180' : ''}`}>▾</span>
            </button>
          </form>

          <div id="filters" className={`${open === null ? 'hidden md:grid' : open ? 'grid' : 'hidden'} mt-5 gap-5 border-t-2 border-ink/10 pt-5 md:grid-cols-[1.6fr_1fr] md:gap-x-8 lg:grid-cols-[2fr_1.2fr_1.2fr_1.2fr]`}>
            {GROUPS.map((g) => (
              <div key={g.key} role="group" aria-labelledby={`g-${g.key}`}>
                <p id={`g-${g.key}`} className="mb-2 text-[14px] font-black uppercase tracking-wide text-btn">{g.label}</p>
                <div className="flex flex-wrap gap-2">
                  <button suppressHydrationWarning type="button" className="chip aria-pressed:bg-lav aria-pressed:text-ink aria-pressed:hover:bg-lav" aria-pressed={!f[g.key]} onClick={() => setFilter(g.key, '')}>
                    {!f[g.key] && <span aria-hidden>✓</span>}Any
                  </button>
                  {g.options.map((o) => (
                    <button suppressHydrationWarning key={o.v} type="button" className="chip aria-pressed:bg-btn aria-pressed:text-cream aria-pressed:shadow-[3px_3px_0_#272331] aria-pressed:hover:bg-btn" aria-pressed={f[g.key] === o.v}
                      onClick={() => setFilter(g.key, f[g.key] === o.v ? '' : o.v)}>
                      {f[g.key] === o.v && <span aria-hidden>✓</span>}{o.label}
                      {g.key === 'subject' && o.v === mine && <span className="sr-only"> (your subject)</span>}
                      {g.key === 'subject' && o.v === mine && <span aria-hidden className="text-[13px]">★</span>}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Results */}
        <div className="mt-8 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-[clamp(24px,2.4vw,32px)] font-black tracking-tight">
            <span aria-live="polite">{shown.length} open {shown.length === 1 ? 'study' : 'studies'}</span>
          </h2>
          {filtered && (
            <button suppressHydrationWarning type="button" onClick={clearAll}
              className="text-[17px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">
              Clear search and filters
            </button>
          )}
        </div>
        {chosen.length > 0 && (
          <ul aria-label="Active filters" className="mt-3 flex flex-wrap gap-2">
            {chosen.map((c) => (
              <li key={c.key}>
                <button suppressHydrationWarning type="button" onClick={() => setFilter(c.key, '')}
                  className="inline-flex min-h-[36px] items-center gap-2 rounded-full border-2 border-ink bg-lav px-3 text-[15px] font-bold transition-colors hover:bg-white">
                  <span><span className="font-medium text-ink/70">{c.group}:</span> {c.label}</span>
                  <span aria-hidden>✕</span><span className="sr-only">Remove filter</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {failed ? (
          <p role="alert" className="mt-5 rounded-ctl border-2 border-danger bg-white p-4 text-[17px] font-medium shadow-[4px_4px_0_#C62828]">
            We couldn’t load studies. Please refresh the page.
          </p>
        ) : shown.length === 0 ? (
          <div className="rise mt-5 rounded-card border-2 border-dashed border-ink/35 bg-white/70 px-6 py-14 text-center">
            <p className="text-[26px] font-black tracking-tight">{filtered ? 'No studies match your search' : 'No open studies right now'}</p>
            <p className="mx-auto mt-2 max-w-[480px] text-[17px] text-muted">
              {filtered ? 'Try a different keyword or remove some filters.' : 'New studies are added regularly. Check back soon.'}
            </p>
            {filtered && <button suppressHydrationWarning type="button" onClick={clearAll} className="btn p sm pop mt-6">Clear search and filters</button>}
          </div>
        ) : (
          <ul className="mt-5 grid gap-6 md:grid-cols-2 md:items-stretch">
            {shown.map((s, i) => (
              <li key={s.id} className="rise" style={{ '--d': `${160 + Math.min(i, 6) * 50}ms` } as React.CSSProperties}>
                <StudyTile study={s} status={applied[s.id]} deadline={deadlineStatus(s, today)} yours={!!mine && s.department === mine} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}

function StudyTile({ study: s, status, deadline, yours }: {
  study: Study; status?: ApplicationStatus; deadline: { text: string; urgent: boolean }; yours: boolean;
}) {
  const crit = s.eligibility ?? [];
  const meta = [s.duration_minutes ? `${s.duration_minutes} min` : null, s.study_type, s.compensation].filter(Boolean) as string[];
  return (
    <article aria-labelledby={`t-${s.id}`} className="pop-card flex h-full flex-col bg-white p-5 md:p-7">
      <div className="flex flex-wrap items-center gap-2">
        {s.department && <span className="pill bg-lav !px-3 !text-[15px] font-bold">{s.department}</span>}
        {s.format && <span className="pill border-ink/60 !px-3 !text-[15px]">{FORMAT_LABEL[s.format]}</span>}
        {yours && <span className="sticker rotate-[-2deg] bg-cream !py-0.5 !text-[14px]">Your subject</span>}
        <span className={`ml-auto text-[15px] font-bold ${deadline.urgent ? 'text-danger' : 'text-muted'}`}>
          {deadline.urgent && <span aria-hidden>● </span>}{deadline.text}
        </span>
      </div>

      <h3 id={`t-${s.id}`} className="mt-3 text-[clamp(21px,2.1vw,26px)] font-black leading-tight tracking-tight [overflow-wrap:anywhere]">
        <Link href={`/participant/study/${s.id}`} className="hover:text-brand">{s.title}</Link>
      </h3>
      {meta.length > 0 && <p className="mt-1 text-[16px] text-muted">{meta.join(' · ')}</p>}

      {crit.length > 0 && (
        <div className="mt-4 rounded-ctl border-2 border-ink bg-page px-4 py-3">
          <p className="text-[14px] font-black uppercase tracking-wide text-btn">Who can take part</p>
          <ul className="mt-1.5 grid gap-1">
            {crit.slice(0, 2).map((c) => (
              <li key={c} className="flex items-start gap-2 text-[16px]">
                <span aria-hidden className="font-black text-btn">✓</span><span className="min-w-0 [overflow-wrap:anywhere]">{c}</span>
              </li>
            ))}
          </ul>
          {crit.length > 2 && <p className="mt-1 pl-6 text-[15px] text-muted">and {crit.length - 2} more</p>}
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
        {status && <span className={`pill !text-[15px] ${STATUS_CLASS[status]}`}>Applied · {PARTICIPANT_STATUS[status]}</span>}
        <Link href={`/participant/study/${s.id}`} className="btn p sm pop ml-auto">
          {status ? 'View study' : 'View details'}<span className="sr-only">: {s.title}</span><span aria-hidden className="ml-1.5">→</span>
        </Link>
      </div>
    </article>
  );
}
