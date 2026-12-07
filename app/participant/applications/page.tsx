import { SubmitButton } from '@/components/SubmitButton';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { withdrawApplication } from '@/app/actions/studies';
import { PARTICIPANT_STATUS, type Application } from '@/lib/types';

const PILL: Record<string, string> = {
  new: 'border-ink/70 bg-white', under_review: 'bg-lav', accepted: 'bg-brand text-cream', declined: 'bg-[#ececec]',
};

export default async function MyApplications({ searchParams }: { searchParams: Promise<{ submitted?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from('applications')
    .select('id, study_id, status, created_at, studies(id, title, department, deadline)')
    .order('created_at', { ascending: false });
  const apps = (data ?? []) as unknown as Application[];

  return (
    <main className="page">
      <h1>My Applications</h1>
      <p className="mt-3 text-[clamp(17px,1.8vw,25px)]">Track the studies you have shown interest in.</p>

      {sp.submitted && (
        <div role="status" className="mt-6 rounded-[20px] bg-lav p-5 text-xl">
          <b>Interest submitted.</b> The researcher will review your application. We will email you when the status changes.
        </div>
      )}

      {apps.length === 0 ? (
        <div className="card mt-8 py-14 text-center">
          <h2 className="text-4xl font-semibold">You have not applied to any studies yet</h2>
          <p className="my-3 mb-7 text-xl">When you express interest in a study, it will appear here with its status.</p>
          <Link href="/participant/browse" className="btn p lg">Browse studies</Link>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4">
          {apps.map((a) => (
            <li key={a.id} className="card flex flex-wrap items-center justify-between gap-4 !p-6">
              <div className="min-w-[240px] flex-1">
                <Link href={`/participant/study/${a.study_id}`} className="text-2xl font-medium hover:text-brand">{a.studies?.title ?? 'Study'}</Link>
                <p className="mt-1 text-lg text-muted">Applied {new Date(a.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`pill ${PILL[a.status]}`}>{PARTICIPANT_STATUS[a.status]}</span>
                {a.status === 'new' && <form action={withdrawApplication.bind(null, a.id)}><SubmitButton className="btn o sm">Withdraw</SubmitButton></form>}
              </div>
            </li>
          ))}
        </ul>
      )}

      <section className="mt-10">
        <h2>What the statuses mean</h2>
        <p className="mt-2.5 max-w-[1100px] text-xl text-muted">
          <b>Pending:</b> the researcher has not looked yet. <b>Under review:</b> the researcher is considering your application.{' '}
          <b>Accepted:</b> you can take part, so check your email for the consent form. <b>Not selected:</b> the study is full or you did not fit the criteria this time.
        </p>
      </section>
    </main>
  );
}
