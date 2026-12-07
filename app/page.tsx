import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { MobileTabs } from '@/components/MobileTabs';
import { sessionNav } from '@/lib/session-nav';
import type { Role } from '@/lib/role';
import { SwipeDeck, type ExampleStudy, type JoinMode } from '@/components/landing/SwipeDeck';
import { createClient } from '@/lib/supabase/server';
import { fmtDate } from '@/lib/format';
import { FORMAT_LABEL, type StudyFormat } from '@/lib/types';

// Landing page (screen 01/08, RC P01).
// Log Task 1 and 2 decisions kept here:
// - one main button (Get Started) plus a clearly separate researcher option,
//   and a lighter "Already have an account? Log in" (US01)
// - a student-first message with a lighter researcher path (Log 2 USP)
// - statuses written as words, never colour alone (US03)
// - privacy explained before sign-up, nothing pre-ticked (US02, R07, R08)
// - nothing outside US01 to US10: no stats, testimonials, bookmarks or payments
// The swipe deck shows real open studies (newest first, via the
// landing_studies() database function, which works without signing in). The
// example studies below, matching the fictional records in supabase/seed.sql,
// are only shown when no study is open.

const EXAMPLES: ExampleStudy[] = [
  {
    title: 'Social Media Use and Wellbeing in Young Adults',
    department: 'Psychology', studyType: 'Survey', format: 'Online', minutes: 30, reward: 'Voluntary',
    eligibility: ['Aged 18 to 25', 'Currently studying at a UK university', 'Use social media at least once a day'],
    closes: '23 Jan 2027',
  },
  {
    title: 'Study Techniques and Exam Performance',
    department: 'Education', studyType: 'Experiment', format: 'In person', minutes: 40, reward: '£15 voucher',
    eligibility: ['Undergraduate student', 'Has an exam this term'],
    closes: '10 Feb 2027',
  },
  {
    title: 'Effects of Remote Working on Team Communication',
    department: 'Business', studyType: 'Survey', format: 'Online', minutes: 20, reward: 'Voluntary',
    eligibility: ['Currently in paid employment', 'Works remotely at least one day a week'],
    closes: '30 Jan 2027',
  },
  {
    title: "Older Adults' Experiences with Health Apps",
    department: 'Health', studyType: 'Interview', format: 'Hybrid', minutes: 60, reward: '£10 voucher',
    eligibility: ['Aged 65 or over', 'Has used a health app in the last year'],
    closes: '2 Jan 2027',
  },
];

// The same words students filter by on Browse Studies (US05).
const TICKER = ['Psychology', 'Online', 'Health', 'Survey', 'Education', 'In person', 'Business', 'Interview', 'Computing', 'Hybrid', 'Environment', 'Experiment', 'Up to 20 minutes'];

// The header follows the session: signed-in people get their own links and
// Sign out (plus the phone tab bar); everyone else gets Login and Sign up.
// Signed-in visitors get buttons to their own pages instead of Get Started
// and Log in (which would only bounce them to their home page).
type Cta = { href: string; label: string };
const CTAS: Record<Role, { main: Cta; second: Cta; researcher: Cta | null }> = {
  researcher: {
    main: { href: '/researcher/dashboard', label: 'Go to my dashboard' },
    second: { href: '/researcher/create', label: 'Create a study' },
    researcher: { href: '/researcher/create', label: 'Create a study' },
  },
  participant: {
    main: { href: '/participant/browse', label: 'Browse studies' },
    second: { href: '/participant/applications', label: 'My applications' },
    researcher: null, // a participant account can't run studies
  },
};

type LandingRow = {
  id: string; title: string; department: string | null; study_type: string | null; format: StudyFormat;
  duration_minutes: number; compensation: string | null; eligibility: string[]; deadline: string | null;
};

async function openStudies(): Promise<ExampleStudy[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('landing_studies', { max_count: 6 });
  if (error || !data?.length) return [];
  return (data as LandingRow[]).map((r) => ({
    id: r.id,
    title: r.title,
    department: r.department ?? 'Research',
    studyType: r.study_type ?? '',
    format: FORMAT_LABEL[r.format] ?? r.format,
    minutes: r.duration_minutes,
    reward: r.compensation || 'Voluntary',
    eligibility: (r.eligibility ?? []).slice(0, 2),
    closes: r.deadline ? fmtDate(r.deadline) : 'when full',
  }));
}

export default async function Landing() {
  const [nav, live] = await Promise.all([sessionNav(), openStudies()]);
  const cta = nav ? CTAS[nav.role] : null;
  const deck = live.length ? live : EXAMPLES;
  // Researchers can't apply, so their cards have no Join button.
  const join: JoinMode = !nav ? 'login' : nav.role === 'participant' ? 'apply' : 'none';
  return (
    <>
      <SiteHeader items={nav?.items} signedIn={Boolean(nav)} />
      <main className="overflow-x-clip">
        <Hero cta={cta} deck={deck} join={join} />
        <Ticker />
        <HowItWorks />
        <ForResearchers cta={cta} />
        <PrivacyPromise />
        <Closing cta={cta} />
      </main>
      <Footer />
      {nav && (
        <>
          {/* Room for the fixed phone tab bar, so it never covers the footer. */}
          <div aria-hidden className="h-24 md:hidden" />
          <MobileTabs items={nav.tabs} />
        </>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ Hero */

function Hero({ cta, deck, join }: { cta: (typeof CTAS)[Role] | null; deck: ExampleStudy[]; join: JoinMode }) {
  return (
    <section className="dot-grid relative">
      <div className="mx-auto grid max-w-[1284px] items-center gap-14 px-4 pb-20 pt-12 md:px-6 lg:grid-cols-[1.1fr_.9fr] lg:gap-10 lg:pb-28 lg:pt-20">
        <div className="relative z-10 text-center lg:text-left">
          <span className="sticker rise-lg rotate-[-3deg] bg-cream" style={{ '--d': '0ms' } as React.CSSProperties}>
            Made for students
          </span>

          <h1 className="rise-lg mt-7 text-[clamp(50px,7.4vw,108px)] font-black leading-[.92] tracking-[-0.045em]" style={{ '--d': '80ms' } as React.CSSProperties}>
            Find research
            <br />
            that fits{' '}
            <span className="relative inline-block text-brand">
              you.
              <svg aria-hidden viewBox="0 0 220 24" preserveAspectRatio="none" className="squiggle absolute -bottom-[.12em] left-0 h-[.24em] w-full">
                <path d="M4 16 C 30 4, 52 4, 74 14 S 120 24, 146 12 S 196 4, 216 12" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
              </svg>
            </span>
          </h1>

          <p className="rise-lg mx-auto mt-8 max-w-[520px] text-[clamp(19px,1.7vw,23px)] leading-relaxed text-ink/85 lg:mx-0" style={{ '--d': '160ms' } as React.CSSProperties}>
            Browse studies, check you qualify and express interest, all in one place, on your phone or laptop.
          </p>

          <div className="rise-lg mt-10 flex flex-wrap justify-center gap-4 lg:justify-start" style={{ '--d': '240ms' } as React.CSSProperties}>
            {cta ? (
              <>
                <Link href={cta.main.href} className="btn p lg pop">{cta.main.label}<span aria-hidden className="ml-2">→</span></Link>
                <Link href={cta.second.href} className="btn o lg pop">{cta.second.label}</Link>
              </>
            ) : (
              <>
                <Link href="/register?role=participant" className="btn p lg pop">Get Started</Link>
                <Link href="/register?role=researcher" className="btn o lg pop">I’m a researcher</Link>
              </>
            )}
          </div>

          {!cta && (
            <p className="rise-lg mt-6 text-[clamp(17px,1.5vw,20px)]" style={{ '--d': '300ms' } as React.CSSProperties}>
              Already have an account?{' '}
              <Link href="/login" className="font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">Log in</Link>
            </p>
          )}
        </div>

        <div className="relative">
          <div aria-hidden className="blob absolute left-1/2 top-[44%] -z-0 h-[min(560px,110vw)] w-[min(560px,110vw)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-lav" />
          <div className="rise-lg relative" style={{ '--d': '200ms' } as React.CSSProperties}>
            <SwipeDeck studies={deck} join={join} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Ticker */

function Ticker() {
  const row = TICKER.map((t) => (
    <span key={t} className="flex items-center gap-6 whitespace-nowrap px-3">
      {t}
      <span aria-hidden className="text-lav/70">✦</span>
    </span>
  ));
  return (
    <div className="-rotate-1 border-y-2 border-ink bg-ink py-4 text-[clamp(20px,2.2vw,30px)] font-bold tracking-tight text-cream">
      <p className="sr-only">Study subjects and formats you can filter by: {TICKER.join(', ')}.</p>
      <div aria-hidden className="flex w-max marquee">
        <div className="flex">{row}</div>
        <div className="flex">{row}</div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- How it works */

function HowItWorks() {
  return (
    <section aria-labelledby="how" className="mx-auto max-w-[1284px] px-4 pb-24 pt-24 md:px-6 md:pt-32">
      <h2 id="how" className="max-w-[760px] text-[clamp(36px,4.6vw,64px)] font-black leading-[1] tracking-[-0.035em]">
        Three steps. <span className="text-brand">No digging</span> through emails and group chats.
      </h2>

      <ol className="mt-14 grid gap-6 lg:grid-cols-3">
        <Step n="01" title="Find a study" body="Search by subject, study type, format and time, and see what you could join." tilt="lg:-rotate-1">
          <div className="rounded-ctl border-2 border-ink bg-white px-4 py-3 text-[17px] text-muted">
            <span aria-hidden className="mr-2">⌕</span>psychology
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="tag border-2 border-btn bg-btn text-cream">Online</span>
            <span className="tag border-2 border-ink bg-white">Up to 20 min</span>
            <span className="tag border-2 border-ink bg-white">Survey</span>
          </div>
        </Step>

        <Step n="02" title="Check you qualify" body="Every study says who can take part, how long it takes and what you’ll do, before you apply." tilt="lg:rotate-1 lg:translate-y-6">
          <p className="text-[15px] font-medium text-muted">Who can take part</p>
          <ul className="mt-2 space-y-2">
            {['Aged 18 to 25', 'Studying at a UK university', 'Use social media daily'].map((t) => (
              <li key={t} className="flex items-center gap-2.5 text-[17px]">
                <span aria-hidden className="grid h-6 w-6 flex-none place-items-center rounded-full bg-btn text-[13px] font-bold text-cream">✓</span>
                {t}
              </li>
            ))}
          </ul>
        </Step>

        <Step n="03" title="Express interest" body="Apply in one go, then follow it in My Applications. Every status is written in plain words." tilt="lg:-rotate-1">
          <div className="flex items-center justify-between gap-3 rounded-ctl border-2 border-ink bg-white px-4 py-3">
            <span className="text-[16px] font-medium leading-tight">Social Media Use and Wellbeing</span>
            <span className="pill border-ink bg-white">Pending</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2 text-[15px]">
            <span className="pill bg-lav">Under review</span>
            <span className="pill bg-brand text-cream">Accepted</span>
            <span className="pill bg-[#ececec]">Not selected</span>
          </div>
        </Step>
      </ol>
    </section>
  );
}

function Step({ n, title, body, tilt, children }: { n: string; title: string; body: string; tilt: string; children: React.ReactNode }) {
  return (
    <li className={`pop-card flex flex-col bg-cream p-6 transition-transform duration-300 md:p-8 ${tilt} hover:rotate-0`}>
      <span aria-hidden className="text-[64px] font-black leading-none tracking-[-0.06em] text-brand">{n}</span>
      <h3 className="mt-3 text-[clamp(24px,2.2vw,30px)] font-bold tracking-tight">{title}</h3>
      <p className="mt-2 text-[18px] leading-relaxed text-ink/85">{body}</p>
      <div className="mt-6 rounded-[20px] border-2 border-dashed border-ink/40 bg-page p-4">{children}</div>
    </li>
  );
}

/* -------------------------------------------------------- For researchers */

function ForResearchers({ cta }: { cta: (typeof CTAS)[Role] | null }) {
  return (
    <section aria-labelledby="researchers" className="px-4 py-10 md:px-6">
      <div className="mx-auto grid max-w-[1284px] items-center gap-12 overflow-hidden rounded-card border-2 border-ink bg-lav p-7 shadow-[6px_6px_0_#272331] md:p-14 lg:grid-cols-2">
        <div>
          <span className="sticker rotate-[2deg] bg-white">For researchers</span>
          <h2 id="researchers" className="mt-6 text-[clamp(34px,4.2vw,58px)] font-black leading-[1] tracking-[-0.035em]">
            Running a study? Find the right people.
          </h2>
          <ul className="mt-8 space-y-4 text-[clamp(18px,1.6vw,21px)]">
            {[
              ['Publish', 'a study with clear eligibility criteria.'],
              ['Edit or close', 'a listing whenever recruitment changes.'],
              ['Review', 'every application in one place, then accept or decline.'],
            ].map(([b, rest]) => (
              <li key={b} className="flex gap-3">
                <span aria-hidden className="mt-2.5 h-2.5 w-2.5 flex-none rounded-full bg-btn" />
                <span><strong className="font-bold">{b}</strong> {rest}</span>
              </li>
            ))}
          </ul>
          {!cta && <Link href="/register?role=researcher" className="btn p lg pop mt-10">I’m a researcher</Link>}
          {cta?.researcher && <Link href={cta.researcher.href} className="btn p lg pop mt-10">{cta.researcher.label}</Link>}
        </div>

        {/* Mini dashboard, using the Log Task 3 wording for progress */}
        <div aria-hidden className="pop-card bg-white p-5 sm:p-6 md:p-7 lg:rotate-[1.5deg]">
          <p className="text-[15px] font-medium text-muted">Study progress</p>
          <p className="mt-1 text-[22px] font-bold leading-tight">Social Media Use and Wellbeing</p>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-[44px] font-black leading-none tracking-tight text-brand">20</span>
            <span className="text-[19px] font-medium">of 50 accepted</span>
          </div>
          <div className="mt-3 h-3.5 overflow-hidden rounded-full border-2 border-ink bg-page">
            <div className="h-full w-2/5 rounded-full bg-btn" />
          </div>
          <p className="mt-2 text-[16px] text-muted">10 new applications</p>

          <div className="mt-6 divide-y-2 divide-ink/10 border-t-2 border-ink/10">
            {[
              ['A', 'Applicant A', 'New', 'border-ink/70 bg-white'],
              ['B', 'Applicant B', 'Under Review', 'bg-lav'],
              ['C', 'Applicant C', 'Accepted', 'bg-brand text-cream'],
            ].map(([i, name, status, cls]) => (
              <div key={name} className="flex items-center gap-3 py-3">
                <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-cream text-[17px] font-bold">{i}</span>
                <div className="min-w-0 flex-1">
                  <p className="whitespace-nowrap text-[17px] font-medium">{name}</p>
                  <p className="text-[14px] text-muted">Meets all criteria</p>
                </div>
                <span className={`pill !px-3 !text-[14px] sm:!px-4 sm:!text-[17px] ${cls}`}>{status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------- Privacy promise */

function PrivacyPromise() {
  const points = [
    ['We only ask for what a study needs.', 'No extra profile questions just because we can.'],
    ['Researchers only see applications for their own studies.', 'Your details are shared with that study’s researcher, and only when you apply.'],
    ['Nothing is pre-ticked.', 'Expressing interest is not the same as consenting to take part. The researcher asks you for that separately.'],
  ];
  return (
    <section aria-labelledby="privacy" className="mt-24 bg-ink text-cream">
      <div className="mx-auto grid max-w-[1284px] gap-12 px-4 py-20 md:px-6 md:py-28 lg:grid-cols-[.8fr_1.2fr]">
        <div>
          <h2 id="privacy" className="text-[clamp(38px,4.8vw,68px)] font-black leading-[.98] tracking-[-0.04em]">
            Your details,<br /><span className="text-lav">your call.</span>
          </h2>
          <Link href="/privacy" className="mt-8 inline-flex items-center gap-2 text-[19px] font-bold text-lav underline decoration-2 underline-offset-4 hover:text-cream">
            Read the privacy information <span aria-hidden>→</span>
          </Link>
        </div>
        <ol className="divide-y divide-cream/20 border-y border-cream/20">
          {points.map(([head, body], i) => (
            <li key={head} className="flex gap-6 py-7">
              <span aria-hidden className="w-10 flex-none text-[28px] font-black leading-none text-lav">{i + 1}</span>
              <div>
                <p className="text-[clamp(20px,2vw,26px)] font-bold leading-snug">{head}</p>
                <p className="mt-2 text-[18px] leading-relaxed text-cream/75">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Closing */

function Closing({ cta }: { cta: (typeof CTAS)[Role] | null }) {
  return (
    <section className="mx-auto max-w-[1284px] px-4 py-24 text-center md:px-6 md:py-32">
      <h2 className="mx-auto max-w-[900px] text-[clamp(42px,6vw,88px)] font-black leading-[.95] tracking-[-0.045em]">
        Your next study is <span className="relative inline-block -rotate-2 rounded-[18px] border-2 border-ink bg-lav px-4 shadow-[4px_4px_0_#272331]">waiting.</span>
      </h2>
      <div className="mt-12 flex flex-wrap justify-center gap-4">
        {cta
          ? <Link href={cta.main.href} className="btn p lg pop">{cta.main.label}<span aria-hidden className="ml-2">→</span></Link>
          : <Link href="/register?role=participant" className="btn p lg pop">Get Started</Link>}
      </div>
      {!cta && (
        <p className="mt-6 text-[clamp(17px,1.5vw,20px)]">
          Already have an account?{' '}
          <Link href="/login" className="font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">Log in</Link>
        </p>
      )}
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t-2 border-ink bg-lav">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-6 md:px-7">
        <Link href="/" className="font-logo text-4xl text-brand" aria-label="ResearchConnect home">ResearchConnect</Link>
        <nav aria-label="Footer" className="flex gap-6 text-[17px] font-medium">
          <Link href="/privacy" className="hover:text-brand">Privacy</Link>
          <Link href="/contact" className="hover:text-brand">Contact Us</Link>
        </nav>
      </div>
    </footer>
  );
}
