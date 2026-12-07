import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient, getAuthUser } from '@/lib/supabase/server';
import { FORMAT_LABEL, type Study } from '@/lib/types';

// US06: what the study is, who can take part, how long, what is expected.
export default async function StudyDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const user = await getAuthUser(supabase); // local token check, no network
  // The study and "have I applied?" are independent: run them together (R4).
  const [{ data }, { data: existing }] = await Promise.all([
    supabase.from('studies').select('*').eq('id', id).eq('status', 'published').maybeSingle(),
    supabase.from('applications').select('id').eq('study_id', id).eq('participant_id', user!.id).maybeSingle(),
  ]);
  if (!data) notFound();
  const s = data as Study;

  return (
    <main className="page">
      <Link href="/participant/browse" className="mb-3 inline-block text-[22px] font-medium text-brand">← Back to all studies</Link>
      <h1 className="text-[clamp(28px,3.4vw,44px)]">{s.title}</h1>
      <div className="mt-4 flex flex-wrap gap-3">
        {s.department && <span className="tag bg-lav">{s.department}</span>}
        <span className="tag border border-ink/70">{FORMAT_LABEL[s.format]}</span>
        <span className="tag bg-brand text-cream">Open for applications</span>
      </div>

      <div className="mt-8 grid items-start gap-9 lg:grid-cols-[1fr_384px]">
        <section className="card grid gap-7">
          <div><h2>About this study</h2><p className="mt-2.5 whitespace-pre-line text-[22px]">{s.description}</p></div>
          <div>
            <h2>Who can take part</h2>
            <ul className="mt-3.5 grid gap-3">
              {s.eligibility.map((e) => <li key={e} className="flex items-center gap-3 text-[clamp(17px,1.7vw,24px)]"><span aria-hidden className="text-brand">✓</span>{e}</li>)}
            </ul>
          </div>
          <div>
            <h2>How your information is used</h2>
            <p className="mt-2.5 text-[22px]">If you apply, the researcher will see your name, university email and course. Applying only shows interest. You will be asked for full consent before the study begins.</p>
            <Link href="/privacy" className="mt-3.5 inline-block text-xl font-medium text-brand underline">Read the privacy information</Link>
          </div>
        </section>

        <aside className="card">
          <h2>Study summary</h2>
          {[['Duration', `${s.duration_minutes} minutes`], ['Format', FORMAT_LABEL[s.format]], ['Application deadline', s.deadline ?? 'Open'], ['Places', `${s.participants_needed} participants`], ['Compensation', s.compensation ?? 'None']].map(([k, v]) => (
            <div key={k} className="mt-5"><div className="text-[19px] text-muted">{k}</div><div className="text-[23px] font-medium">{v}</div></div>
          ))}
          {existing ? (
            <p className="mt-7 rounded-[20px] bg-lav p-4">You have already shown interest in this study. <Link href="/participant/applications" className="font-medium text-brand underline">View My Applications</Link></p>
          ) : (
            <>
              <Link href={`/participant/apply/${s.id}`} className="btn p lg mt-7 w-full">Express Interest</Link>
              <p className="mt-3.5 text-lg text-muted">Applying shows interest only. It is separate from consent to take part in the study.</p>
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
