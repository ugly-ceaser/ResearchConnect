'use client';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

// Thin purple bar across the top of the page that starts the moment someone
// clicks an internal link or submits a search/filter form, and finishes when
// the new page arrives. Without it, the old page just sits there while the
// server works, which looks like the app has frozen.
//
// Listens on window in the bubble phase: Next's <Link> calls preventDefault,
// so that can't be used to skip clicks, but the study wizard's "Leave without
// saving?" guard stops propagation when cancelled, so cancelled clicks never
// reach this listener.
type Phase = 'idle' | 'loading' | 'done';
const SAFETY_MS = 15000;

export function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [phase, setPhase] = useState<Phase>('idle');
  const [run, setRun] = useState(0);
  const phaseRef = useRef<Phase>('idle');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const set = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
    if (p === 'loading') document.documentElement.dataset.navigating = '';
    else delete document.documentElement.dataset.navigating;
  };
  const finish = () => {
    if (phaseRef.current !== 'loading') return;
    clear();
    set('done');
    timers.current.push(setTimeout(() => set('idle'), 450));
  };

  // The new page is here.
  useEffect(() => { finish(); }, [pathname, search]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const start = () => {
      clear();
      setRun((n) => n + 1);
      set('loading');
      timers.current.push(setTimeout(finish, SAFETY_MS));
    };
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a || !a.href || a.hasAttribute('download')) return;
      if (a.target && a.target !== '_self') return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // same page or #hash
      start();
    };
    const onSubmit = (e: SubmitEvent) => {
      const f = e.target as HTMLFormElement;
      // Only plain GET forms (search, filters). Server-action buttons show
      // their own progress (SubmitButton). Skip forms that were stopped.
      if (e.defaultPrevented || (f.getAttribute('method') ?? '').toLowerCase() !== 'get') return;
      start();
    };
    window.addEventListener('click', onClick);
    window.addEventListener('submit', onSubmit);
    return () => { window.removeEventListener('click', onClick); window.removeEventListener('submit', onSubmit); clear(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'idle') return null;
  return (
    <div aria-hidden className={`nav-progress ${phase === 'done' ? 'is-done' : ''}`}>
      <div key={run} className="nav-progress-bar" />
    </div>
  );
}
