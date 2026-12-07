import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { FORMAT_LABEL, type Study } from '@/lib/types';

type Search = { q?: string; subject?: string; type?: string; format?: string; time?: string };

const SUBJECTS = ['Psychology', 'Health', 'Business', 'Education', 'Environment', 'Computing'];
const TYPES = ['Survey', 'Interview', 'Experiment'];

// US04 and US05: browse, search and filter by subject, type, format and time.
export default async function Browse({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const supabase = await createClient();

  let query = supabase.from('studies').select('*').eq('status', 'published').order('deadline', { ascending: true });
  const q = (sp.q ?? '').replace(/[%,()\\]/g, ' ').trim();
  if (q) query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`);
  if (sp.subject) query = query.eq('department', sp.subject);
  if (sp.type) query = query.eq('study_type', sp.type);
  if (sp.format && sp.format in FORMAT_LABEL) query = query.eq('format', sp.format);
  if (sp.time === 'short') query = query.lte('duration_minutes', 20);
  if (sp.time === 'mid') query = query.gt('duration_minutes', 20).lte('duration_minutes', 40);
  if (sp.time === 'long') query = query.gt('duration_minutes', 40);

  const { data, error } = await query;
  const studies = (data ?? []) as Study[];
  const filtered = Boolean(q || sp.subject || sp.type || sp.format || sp.time);

  return (
    <main className="page">
      <h1>Browse Studies</h1>
      <p className="mt-3 text-[clamp(17px,1.8vw,25px)]">Find research you can take part in and see if you qualify.</p>

      <form role="search" className="mt-7" method="get">
        <div className="flex gap-4">
          <input suppressHydrationWarning name="q" defaultValue={sp.q} aria-label="Search studies by keyword" placeholder="Search studies by keyword" className="input max-w-[830px]" />
          <button suppressHydrationWarning className="btn p lg">Search</button>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <select suppressHydrationWarning name="subject" aria-label="Subject" defaultValue={sp.subject ?? ''} className="!min-h-[53px] !w-auto text-xl font-medium">
            <option value="">Subject</option>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select suppressHydrationWarning name="type" aria-label="Study type" defaultValue={sp.type ?? ''} className="!min-h-[53px] !w-auto text-xl font-medium">
            <option value="">Study type</option>{TYPES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select suppressHydrationWarning name="format" aria-label="Format" defaultValue={sp.format ?? ''} className="!min-h-[53px] !w-auto text-xl font-medium">
            <option value="">Format</option>
            {Object.entries(FORMAT_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <select suppressHydrationWarning name="time" aria-label="Time commitment" defaultValue={sp.time ?? ''} className="!min-h-[53px] !w-auto text-xl font-medium">
            <option value="">Time commitment</option>
            <option value="short">Up to 20 minutes</option><option value="mid">21 to 40 minutes</option><option value="long">Over 40 minutes</option>
          </select>
          <button suppressHydrationWarning className="btn l sm">Apply filters</button>
          {filtered && <Link href="/participant/browse" className="font-medium text-brand underline">Clear filters</Link>}
        </div>
      </form>

      {error && <p role="alert" className="err mt-8">We could not load studies. Please refresh the page.</p>}
      <p className="mb-5 mt-6 text-xl text-muted" aria-live="polite">{studies.length} open {studies.length === 1 ? 'study' : 'studies'}</p>

      {studies.length === 0 && !error ? (
        <div className="card py-14 text-center">
          <h2 className="text-4xl font-semibold">No studies match your search</h2>
          <p className="mx-auto my-3 mb-7 max-w-[640px] text-xl">Try a different keyword or remove some filters. New studies are added regularly.</p>
          <Link href="/participant/browse" className="btn p lg">Clear search and filters</Link>
        </div>
      ) : (
        <ul className="grid gap-6 md:grid-cols-2">
          {studies.map((s) => (
            <li key={s.id} className="card flex flex-col gap-3.5">
              <div className="flex flex-wrap gap-2">
                {s.department && <span className="tag bg-lav">{s.department}</span>}
                <span className="tag border border-ink/70">{FORMAT_LABEL[s.format]}</span>
              </div>
              <h2 className="text-[clamp(20px,2.2vw,28px)] leading-snug">{s.title}</h2>
              <p className="text-[19px] text-muted">{s.duration_minutes} minutes{s.deadline ? ` · Closes ${s.deadline}` : ''}</p>
              {s.eligibility[0] && <p className="text-[19px]">Who can take part: {s.eligibility[0]}</p>}
              <div className="mt-auto flex justify-end">
                <Link href={`/participant/study/${s.id}`} className="btn p sm !min-h-[50px] !text-xl">View details</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
