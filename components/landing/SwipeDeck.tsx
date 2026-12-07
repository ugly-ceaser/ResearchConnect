'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

// Hero deck for the landing page. Echoes Log Task 1 feature F01 ("swipeable
// study cards", US04). Every card shows the details Log Task 2 asked for on the
// front of a card: duration, format, reward and who can take part.
// Swipe, drag, the arrow buttons and the arrow keys all do the same thing, so
// nothing depends on a gesture or on hover.
// Cards show real open studies when there are any (they have an id), else the
// fictional examples. Each card has a Join button: signed-out visitors go to
// login and then straight to that study's Express interest page. The card
// size never changes: long titles and criteria are clipped to fit.

export type ExampleStudy = {
  /** Set for real studies; examples have none. */
  id?: string;
  title: string;
  department: string;
  studyType: string;
  format: string;
  minutes: number;
  reward: string;
  eligibility: string[];
  closes: string;
};

const SURFACES = ['bg-white', 'bg-cream', 'bg-lav', 'bg-white'];
const THRESHOLD = 90; // px of drag before a card is sent to the back

/** login: signed out · apply: signed-in participant · none: researcher (can't apply). */
export type JoinMode = 'login' | 'apply' | 'none';

function joinHref(id: string | undefined, mode: JoinMode) {
  if (mode === 'apply') return id ? `/participant/apply/${id}` : '/participant/browse';
  return id ? `/login?next=${encodeURIComponent(`/participant/apply/${id}`)}` : '/login';
}

export function SwipeDeck({ studies, join = 'login' }: { studies: ExampleStudy[]; join?: JoinMode }) {
  const real = studies.some((s) => s.id);
  const [order, setOrder] = useState(() => studies.map((_, i) => i));
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [leaving, setLeaving] = useState<-1 | 0 | 1>(0);
  const startX = useRef<number | null>(null);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const next = useCallback((dir: -1 | 1 = 1) => {
    if (leaving) return;
    setLeaving(dir);
    window.setTimeout(() => {
      setOrder((o) => [...o.slice(1), o[0]]);
      setLeaving(0);
      setDx(0);
    }, reduced.current ? 0 : 280);
  }, [leaving]);

  const prev = useCallback(() => {
    if (leaving) return;
    setOrder((o) => [o[o.length - 1], ...o.slice(0, -1)]);
    setDx(0);
  }, [leaving]);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    // Let the Join button be clicked: capturing the pointer would swallow it.
    if (leaving || (e.target as Element).closest('a, button')) return;
    startX.current = e.clientX;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (startX.current === null) return;
    setDx(e.clientX - startX.current);
  }
  function onPointerUp() {
    if (startX.current === null) return;
    startX.current = null;
    setDragging(false);
    if (Math.abs(dx) > THRESHOLD) next(dx > 0 ? 1 : -1);
    else setDx(0);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowRight') { e.preventDefault(); next(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  }

  const current = order[0];

  return (
    <section
      aria-roledescription="carousel"
      aria-label={real ? 'Open studies' : 'Example studies'}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="relative mx-auto w-full max-w-[440px] rounded-card focus-visible:outline-offset-8"
    >
      {/* Card stack */}
      <div className="relative h-[400px] sm:h-[420px]">
        {order.map((studyIndex, depth) => {
          const s = studies[studyIndex];
          const top = depth === 0;
          let transform: string;
          if (top) {
            const x = leaving ? leaving * 140 : 0;
            transform = leaving
              ? `translateX(${x}%) rotate(${leaving * 18}deg)`
              : `translateX(${dx}px) rotate(${dx / 18}deg)`;
          } else if (depth === 1) {
            transform = 'translate(18px, 14px) rotate(4deg) scale(.97)';
          } else if (depth === 2) {
            transform = 'translate(-16px, 26px) rotate(-5deg) scale(.94)';
          } else {
            transform = 'translate(0, 34px) scale(.9)';
          }
          return (
            <div
              key={studyIndex}
              aria-hidden={!top}
              inert={!top}
              onPointerDown={top ? onPointerDown : undefined}
              onPointerMove={top ? onPointerMove : undefined}
              onPointerUp={top ? onPointerUp : undefined}
              onPointerCancel={top ? onPointerUp : undefined}
              style={{
                transform,
                zIndex: studies.length - depth,
                opacity: depth > 2 ? 0 : 1,
                transition: top && dragging ? 'none' : 'transform 320ms cubic-bezier(.2,.8,.2,1), opacity 320ms',
                touchAction: 'pan-y',
              }}
              className={`pop-card absolute inset-0 flex select-none flex-col p-6 sm:p-7 ${SURFACES[studyIndex % SURFACES.length]} ${top ? 'cursor-grab active:cursor-grabbing' : ''}`}
            >
              <div className="flex items-center gap-2">
                <span className="tag min-w-0 truncate border-2 border-ink bg-white">{s.department}</span>
                <span className="tag flex-none border-2 border-ink">{s.format}</span>
                {join !== 'none' && (
                  <Link href={joinHref(s.id, join)} draggable={false}
                    className="btn p sm pop ml-auto flex-none !min-h-[40px] !px-4 !text-[16px]">
                    Join<span className="sr-only">: {s.title}</span><span aria-hidden className="ml-1.5">→</span>
                  </Link>
                )}
              </div>

              <p className="mt-5 line-clamp-2 text-[clamp(22px,2.2vw,27px)] font-bold leading-[1.15] tracking-[-0.01em] [overflow-wrap:anywhere]">{s.title}</p>
              <p className="mt-1.5 truncate text-[16px] text-muted">{[s.studyType, `Closes ${s.closes}`].filter(Boolean).join(' · ')}</p>

              <dl className="mt-5 grid grid-cols-2 gap-3 text-[16px]">
                <div className="rounded-ctl border-2 border-ink bg-white px-3 py-2">
                  <dt className="text-[13px] font-medium uppercase tracking-wide text-muted">Time</dt>
                  <dd className="text-[19px] font-bold">{s.minutes} min</dd>
                </div>
                <div className="rounded-ctl border-2 border-ink bg-white px-3 py-2">
                  <dt className="text-[13px] font-medium uppercase tracking-wide text-muted">Reward</dt>
                  <dd className="truncate text-[19px] font-bold">{s.reward}</dd>
                </div>
              </dl>

              <div className="mt-auto pt-4">
                <p className="text-[15px] font-medium text-muted">Who can take part</p>
                <ul className="mt-1.5 space-y-1">
                  {s.eligibility.slice(0, 2).map((e) => (
                    <li key={e} className="flex items-start gap-2 text-[17px] leading-snug">
                      <span aria-hidden className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full bg-btn text-[12px] font-bold text-cream">✓</span>
                      <span className="line-clamp-1 min-w-0 [overflow-wrap:anywhere]">{e}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}

        <span aria-hidden className="sticker absolute -left-4 -top-5 z-20 rotate-[-8deg] bg-cream sm:-left-8">
          Swipe me
        </span>
      </div>

      {/* Controls: always available, so the deck never relies on a gesture */}
      <div className="mt-12 flex items-center justify-between gap-4">
        <button suppressHydrationWarning type="button" onClick={prev} aria-label={real ? 'Previous study' : 'Previous example study'} className="deck-btn">
          <span aria-hidden>←</span>
        </button>
        <p aria-live="polite" className="text-[16px] font-medium text-muted">
          {real ? 'Study' : 'Example study'} {current + 1} of {studies.length}
        </p>
        <button suppressHydrationWarning type="button" onClick={() => next(1)} aria-label={real ? 'Next study' : 'Next example study'} className="deck-btn">
          <span aria-hidden>→</span>
        </button>
      </div>
    </section>
  );
}
