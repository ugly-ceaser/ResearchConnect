'use client';
import Link from 'next/link';
import { useActionState, useEffect, useRef, useState } from 'react';
import { sendMessage } from '@/app/actions/studies';
import { Field } from '@/components/Field';
import { SubmitButton } from '@/components/SubmitButton';
import { CONTACT_TOPICS, MESSAGE_LIMITS } from '@/lib/contact';
import type { FormState } from '@/lib/validation';

type Role = 'participant' | 'researcher';
type Quick = { q: string; a: string; href?: string; cta?: string };

// Contact Us, laid out like the other signed-in pages (dashboard, study
// details): sticker + heading with the key fact on the right, a row of cards,
// then the main card beside a lavender side panel.
// "Before you write": the things people most often ask about, each with a
// direct link, so they may not need to send a message at all.
const QUICK: Record<Role, Quick[]> = {
  participant: [
    { q: 'Changed your mind about a study?', a: 'You can withdraw a pending application yourself.', href: '/participant/applications', cta: 'My Applications' },
    { q: 'Wondering how your data is used?', a: 'What we hold and why is all in one place.', href: '/privacy', cta: 'Privacy information' },
    { q: 'A concern about a study’s ethics?', a: 'Contact the researcher’s university ethics office as well as us.' },
  ],
  researcher: [
    { q: 'Study full?', a: 'Close it so no one else applies. You can reopen it any time.', href: '/researcher/studies', cta: 'My Studies' },
    { q: 'Questions about participants’ data?', a: 'How applicant details are stored and shared is all in one place.', href: '/privacy', cta: 'Privacy information' },
    { q: 'Ethics approval questions?', a: 'Your university ethics office is the right place to ask.' },
  ],
};

const NEXT = [
  { t: 'You send your message', d: 'Pick a topic and tell us what’s happening. Include the study title if it’s about one.' },
  { t: 'We read it', d: 'A member of the ResearchConnect team reads every message.' },
  { t: 'We reply by email', d: 'Within 2 working days, Monday to Friday, to the address you give.' },
];

// Numbered section marker, the same shape as the study wizard's step dots.
const Num = ({ n, on = true }: { n: number; on?: boolean }) => (
  <span aria-hidden className={`grid h-8 w-8 flex-none place-items-center rounded-full border-2 border-ink text-[14px] font-black ${on ? 'bg-btn text-cream' : 'bg-white'}`}>{n}</span>
);

export function ContactForm({ role, firstName, name, email }: { role: Role; firstName: string; name: string; email: string }) {
  const [state, action] = useActionState<FormState, FormData>(sendMessage, {});
  const topics = CONTACT_TOPICS[role];
  const e = state.errors ?? {};
  // Topic and message are controlled, so they survive a failed submit (React
  // resets uncontrolled fields after every action) and drive the counter.
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');
  const [dismissed, setDismissed] = useState<FormState | null>(null);
  const sent = Boolean(state.ok) && state !== dismissed;
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const placeholder = topics.find((t) => t.value === topic)?.placeholder ?? 'How can we help?';
  const count = message.trim().length;
  const over = count > MESSAGE_LIMITS.max;
  const home = role === 'researcher' ? { href: '/researcher/dashboard', label: 'Back to Dashboard' } : { href: '/participant/browse', label: 'Back to Browse Studies' };

  // After a submit: move focus to the confirmation, or to the first problem.
  useEffect(() => {
    if (state.ok) { doneRef.current?.focus(); return; }
    if (state.errors) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  const another = () => { setDismissed(state); setTopic(''); setMessage(''); };

  return (
    <main className="dot-grid min-h-screen">
      <div className="mx-auto max-w-[1284px] px-4 pb-32 pt-8 md:px-6 md:pt-12">
        {/* Heading + the one fact people want first (where other pages put their main action). */}
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="rise">
            <span className="sticker rotate-[-2deg] bg-cream">Help &amp; support</span>
            <h1 className="mt-4 text-[clamp(36px,4.6vw,60px)] font-black leading-[1] tracking-[-0.04em]">Contact <span className="text-brand">us</span></h1>
            <p className="mt-3 max-w-[640px] text-[clamp(17px,1.6vw,20px)] text-ink/80">Questions about your account, {role === 'researcher' ? 'your studies' : 'a study'} or your data? Send us a message and we’ll get back to you.</p>
          </div>
          <p className="rise flex items-center gap-3 rounded-full border-2 border-ink bg-white py-2 pl-2 pr-5 shadow-[4px_4px_0_#272331]" style={{ '--d': '80ms' } as React.CSSProperties}>
            <span aria-hidden className="grid h-11 w-11 place-items-center rounded-full border-2 border-ink bg-lav text-[20px]">⏱</span>
            <span className="leading-tight">
              <span className="block text-[14px] font-bold text-muted">We reply within</span>
              <span className="block text-[19px] font-black tracking-tight">2 working days</span>
            </span>
          </p>
        </div>

        {/* Before you write: quick answers, as a row of cards like the dashboard overview. */}
        <section aria-labelledby="quick-h" className="mt-10">
          <h2 id="quick-h" className="rise text-[clamp(22px,2.2vw,28px)] font-black tracking-tight" style={{ '--d': '100ms' } as React.CSSProperties}>Before you write</h2>
          <ul className="mt-4 grid gap-4 md:grid-cols-3 md:gap-6">
            {QUICK[role].map((x, i) => (
              <li key={x.q} className="rise" style={{ '--d': `${120 + i * 50}ms` } as React.CSSProperties}>
                <div className={`pop-card flex h-full flex-col p-5 md:p-6 ${i === 0 ? 'bg-lav' : 'bg-white'}`}>
                  <p className="text-[19px] font-black leading-snug tracking-tight">{x.q}</p>
                  <p className="mt-1.5 text-[16px] leading-snug text-ink/80">{x.a}</p>
                  {x.href && (
                    <Link href={x.href} className="mt-auto inline-flex self-start pt-4 text-[17px] font-bold text-brand underline decoration-2 underline-offset-4 hover:text-btn">
                      {x.cta} <span aria-hidden className="ml-1">→</span>
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-10 grid items-start gap-6 lg:grid-cols-[1fr_380px] lg:gap-8">
          {sent ? (
            <section aria-labelledby="sent-h" className="rise pop-card bg-white p-5 md:p-8">
              <span aria-hidden className="grid h-14 w-14 place-items-center rounded-full border-2 border-ink bg-btn text-[26px] font-black text-cream shadow-[3px_3px_0_#272331]">✓</span>
              <h2 id="sent-h" ref={doneRef} tabIndex={-1} className="mt-5 text-[clamp(26px,2.6vw,34px)] font-black leading-tight tracking-tight outline-none">
                Message sent{firstName ? `, thanks ${firstName}` : ''}
              </h2>
              <p className="mt-2 text-[18px] leading-relaxed">
                We’ll reply to <b className="[overflow-wrap:anywhere]">{state.values?.email}</b> within 2 working days.
              </p>
              <div className="mt-6 rounded-[20px] border-2 border-ink bg-page p-5">
                <p className="text-[15px] text-muted">What you sent</p>
                <p className="mt-2"><span className="pill border-2 border-ink bg-lav !text-[15px] font-bold">{state.values?.topic}</span></p>
                <p className="mt-3 line-clamp-4 whitespace-pre-line text-[17px] leading-relaxed [overflow-wrap:anywhere]">{state.values?.message}</p>
              </div>
              <div className="mt-7 flex flex-col gap-3 border-t-2 border-ink/10 pt-6 sm:flex-row">
                <Link href={home.href} className="btn p sm pop">{home.label}</Link>
                <button suppressHydrationWarning type="button" onClick={another} className="btn o sm pop">Send another message</button>
              </div>
            </section>
          ) : (
            <form ref={formRef} action={action} noValidate aria-labelledby="form-h"
              className="rise pop-form pop-card min-w-0 bg-white p-5 sm:p-7 md:p-8" style={{ '--d': '200ms' } as React.CSSProperties}>
              <h2 id="form-h" className="text-[clamp(24px,2.4vw,32px)] font-black tracking-tight">Send us a message</h2>
              <p className="mt-1 text-[17px] text-muted">All three parts are needed.</p>

              {state.message && (
                <p role="alert" className="mt-6 rounded-ctl border-2 border-danger bg-white p-4 text-[17px] font-medium shadow-[4px_4px_0_#C62828]">{state.message}</p>
              )}

              {/* 1. Topic */}
              <fieldset className={`field mt-7 ${e.topic ? 'bad' : ''}`} aria-describedby={e.topic ? 'topic-err' : undefined}>
                <legend className="mb-3 text-[19px] font-bold">
                  <span className="flex items-center gap-3"><Num n={1} on={Boolean(topic)} /><span className="req">What’s it about?</span></span>
                </legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {topics.map((t, i) => (
                    <label key={t.value} className="block">
                      <input suppressHydrationWarning type="radio" name="topic" value={t.value} checked={topic === t.value}
                        onChange={() => setTopic(t.value)} aria-invalid={e.topic && i === 0 ? true : undefined} className="peer sr-only" />
                      <span className="role-tile">
                        <span className="flex items-center justify-between gap-3">
                          <span className="text-[18px] font-black leading-snug tracking-tight">{t.value}</span>
                          <span aria-hidden className="dot grid h-6 w-6 flex-none place-items-center rounded-full border-2 border-current" />
                        </span>
                        <span className="desc mt-1 block text-[15px] leading-snug text-muted">{t.desc}</span>
                      </span>
                    </label>
                  ))}
                </div>
                {e.topic && <p id="topic-err" role="alert" className="err">{e.topic}</p>}
              </fieldset>

              {/* 2. Details (filled in from the account; editable) */}
              <div className="border-t-2 border-ink/10 pt-7">
                <h3 className="flex items-center gap-3 text-[19px] font-bold"><Num n={2} />Your details</h3>
                <p className="mb-4 mt-1 pl-11 text-[16px] text-muted">From your account. Change them if you’d like the reply somewhere else.</p>
                <div className="grid gap-x-5 sm:grid-cols-2">
                  <Field label="Your name" name="name" required autoComplete="name" defaultValue={state.values?.name ?? name} error={e.name} />
                  <Field label="Email for our reply" name="email" type="email" required autoComplete="email" defaultValue={state.values?.email ?? email} error={e.email} />
                </div>
              </div>

              {/* 3. Message */}
              <div className={`field border-t-2 border-ink/10 pt-7 ${e.message || over ? 'bad' : ''}`}>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <label htmlFor="message" className="!mb-0 flex items-center gap-3 text-[19px] font-bold">
                    <Num n={3} on={count >= MESSAGE_LIMITS.min && !over} /><span className="req">Your message</span>
                  </label>
                  <span id="message-count" aria-live="polite" className={`text-[14px] tabular-nums ${over ? 'font-bold text-danger' : 'text-muted'}`}>
                    {count.toLocaleString('en-GB')} / {MESSAGE_LIMITS.max.toLocaleString('en-GB')}
                  </span>
                </div>
                <textarea suppressHydrationWarning id="message" name="message" rows={7} value={message} onChange={(ev) => setMessage(ev.target.value)}
                  placeholder={placeholder} aria-invalid={e.message ? true : undefined}
                  aria-describedby={`message-count${e.message ? ' message-err' : ''}`} />
                {e.message && <p id="message-err" role="alert" className="err">{e.message}</p>}
              </div>

              <div className="mt-2 flex flex-col-reverse gap-4 border-t-2 border-ink/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <p className="max-w-[420px] text-[15px] text-muted">
                  We only use these details to reply to you. <Link href="/privacy" className="qa-link">Privacy information</Link>
                </p>
                <SubmitButton className="btn p pop w-full !min-h-[52px] !px-6 !text-[18px] sm:w-auto">Send message <span aria-hidden className="ml-1.5">→</span></SubmitButton>
              </div>
            </form>
          )}

          {/* What happens next: the lavender side panel, like the dashboard tip. */}
          <aside aria-labelledby="next-h" className="rise rounded-card border-2 border-ink bg-lav p-6 shadow-[6px_6px_0_#272331] md:p-8 lg:sticky lg:top-28"
            style={{ '--d': '240ms' } as React.CSSProperties}>
            <span className="sticker rotate-[2deg] bg-white">Next steps</span>
            <h2 id="next-h" className="mt-5 text-[22px] font-black tracking-tight">What happens next</h2>
            <ol className="mt-4 grid gap-5">
              {NEXT.map((x, i) => (
                <li key={x.t} className="flex gap-3">
                  <Num n={i + 1} on={sent || i === 0} />
                  <div className="text-[16px] leading-snug">
                    <p className="text-[17px] font-bold">{x.t}</p>
                    <p className="mt-0.5 text-ink/80">{x.d}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-6 border-t-2 border-ink/15 pt-5 text-[15px] text-ink/80">
              Replies come from the ResearchConnect team, so check your junk folder if you haven’t heard back.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}
