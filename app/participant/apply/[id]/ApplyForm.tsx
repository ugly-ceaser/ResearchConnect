'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { expressInterest } from '@/app/actions/applications';
import { CheckField, Field } from '@/components/Field';
import { SubmitButton } from '@/components/SubmitButton';
import type { FormState } from '@/lib/validation';

interface Props { studyId: string; title: string; eligibility: string[]; name: string; email: string; course: string }

// US07: Express Interest. Privacy notice sits right above an UNTICKED consent box (R08).
export function ApplyForm({ studyId, title, eligibility, name, email, course }: Props) {
  const [state, action] = useActionState<FormState, FormData>(expressInterest.bind(null, studyId), {});
  const e = state.errors ?? {};
  return (
    <main className="page">
      <Link href={`/participant/study/${studyId}`} className="mb-3 inline-block text-[22px] font-medium text-brand">← Back to study details</Link>
      <h1>Express Interest</h1>
      <p className="mb-8 mt-2.5 text-2xl text-muted">{title}</p>
      <form action={action} noValidate className="grid gap-6">
        {state.message && <p role="alert" className="err text-xl">{state.message}</p>}

        <section className="card grid gap-x-6 md:grid-cols-[340px_1fr]">
          <div><p className="text-[22px] font-medium text-brand">STEP 1</p><h2 className="my-1.5 text-[34px] font-semibold">Your details</h2><p className="text-[22px]">Pre-filled from your account.</p></div>
          <div>
            <div className="grid gap-x-6 md:grid-cols-2">
              <div className="field"><label>Full name</label><input suppressHydrationWarning className="input bg-[#f6f4fa]" value={name} readOnly /></div>
              <div className="field"><label>University email</label><input suppressHydrationWarning className="input bg-[#f6f4fa]" value={email} readOnly /></div>
            </div>
            <Field label="Course and year" name="course" required defaultValue={state.values?.course ?? course} error={e.course} />
            <Field label="Note to researcher (optional)" name="note" placeholder="Anything we should know?" defaultValue={state.values?.note} />
          </div>
        </section>

        <section className="card grid gap-x-6 md:grid-cols-[340px_1fr]">
          <div><p className="text-[22px] font-medium text-brand">STEP 2</p><h2 className="my-1.5 text-[34px] font-semibold">Check you qualify</h2><p className="text-[22px]">Tick each one that applies to you.</p></div>
          <div>
            <div className={e.elig ? 'bad' : ''}>
              {eligibility.map((c) => (
                <div key={c} className="mb-4"><label className="check"><input suppressHydrationWarning type="checkbox" name="elig" value={c} /><span className="box" aria-hidden /><span>I meet: {c}</span></label></div>
              ))}
              {e.elig && <p role="alert" className="err">{e.elig}</p>}
            </div>
            <p className="mt-2 text-lg text-muted">All criteria must be met. The researcher confirms your eligibility.</p>
          </div>
        </section>

        <section className="card grid gap-x-6 md:grid-cols-[340px_1fr]">
          <div><p className="text-[22px] font-medium text-brand">STEP 3</p><h2 className="my-1.5 text-[34px] font-semibold">Privacy and consent</h2><p className="text-[22px]">Please read before you submit.</p></div>
          <div>
            <p className="mb-4 rounded-[20px] bg-lav p-5 text-xl">Applying shares your name, email, course and year with the researcher for this study only. It is not consent to take part. You will be asked for full informed consent before the study begins, and you can withdraw your application at any time.</p>
            <Link href="/privacy" className="mb-5 inline-block text-xl font-medium text-brand underline">Read the full privacy information</Link>
            <CheckField name="consent" error={e.consent}>I understand how my information will be used and agree to share it with the researcher.</CheckField>
          </div>
        </section>

        <div className="flex justify-end gap-4">
          <Link href={`/participant/study/${studyId}`} className="btn l lg">Cancel</Link>
          <SubmitButton className="btn p lg">Submit interest</SubmitButton>
        </div>
      </form>
    </main>
  );
}
