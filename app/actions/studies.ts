'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { type FormState, parseDmy, validateStudy } from '@/lib/validation';
import { ALL_TOPICS, MESSAGE_LIMITS } from '@/lib/contact';
import type { ApplicationStatus } from '@/lib/types';

const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
// After an action the page shows a short message (components/researcher/
// FlashToast.tsx), passed as ?flash=... so it survives the redirect.
// ?hl=<id> highlights the study or application that was just changed.
type Flash = 'published' | 'draft' | 'updated' | 'closed' | 'reopened' | 'accepted' | 'declined' | 'under_review';
function withFlash(path: string, flash: Flash, hl?: string) {
  const url = new URL(path, 'http://x');
  url.searchParams.set('flash', flash);
  if (hl) url.searchParams.set('hl', hl);
  return url.pathname + url.search;
}
// Only ever send people back inside the researcher area.
const safeBack = (p?: string) => (p && p.startsWith('/researcher/') && !p.startsWith('//') ? p : '/researcher/studies');

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function read(fd: FormData) {
  const values = Object.fromEntries(
    ['title', 'description', 'department', 'study_type', 'intended_audience', 'participants_needed', 'format', 'duration_minutes', 'compensation', 'deadline'].map((k) => [k, s(fd, k)]),
  );
  const elig = fd.getAll('elig').map((x) => String(x).trim()).filter(Boolean);
  return { values, elig };
}

function row(values: Record<string, string>, elig: string[]) {
  const d = parseDmy(values.deadline);
  return {
    title: values.title,
    description: values.description || null,
    department: values.department || null,
    study_type: values.study_type || null,
    intended_audience: values.intended_audience || null,
    participants_needed: values.participants_needed ? Number(values.participants_needed) : null,
    format: values.format || null,
    duration_minutes: values.duration_minutes ? Number(values.duration_minutes) : null,
    compensation: values.compensation || null,
    deadline: d ? iso(d) : null,
    eligibility: elig,
  };
}

// US08: create and publish (or save as draft).
export async function createStudy(_: FormState, fd: FormData): Promise<FormState> {
  const { values, elig } = read(fd);
  const publish = fd.get('intent') === 'publish';
  const errors = validateStudy(values, elig, publish, true);
  if (Object.keys(errors).length) return { errors, values: { ...values, __elig: elig.join('\n') } };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data, error } = await supabase.from('studies').insert({
    ...row(values, elig), researcher_id: user.id, status: publish ? 'published' : 'draft',
  }).select('id').single();
  if (error || !data) return { message: 'We could not save the study. Please try again.', values: { ...values, __elig: elig.join('\n') } };
  revalidatePath('/researcher', 'layout');
  revalidatePath('/participant', 'layout');
  // My Studies opens on the matching tab, with the new study highlighted.
  redirect(withFlash(`/researcher/studies?tab=${publish ? 'Published' : 'Draft'}`, publish ? 'published' : 'draft', data.id));
}

// US09: edit. Drafts can be published from here too.
export async function updateStudy(id: string, _: FormState, fd: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data: current } = await supabase.from('studies').select('status').eq('id', id).single();
  if (!current) return { message: 'This study could not be found.' };
  const { values, elig } = read(fd);
  const publishing = fd.get('intent') === 'publish';
  const wasLive = current.status !== 'draft';
  const errors = validateStudy(values, elig, wasLive || publishing, publishing);
  if (Object.keys(errors).length) return { errors, values: { ...values, __elig: elig.join('\n') } };

  const { error } = await supabase.from('studies')
    .update({ ...row(values, elig), ...(publishing ? { status: 'published' } : {}) }).eq('id', id);
  if (error) return { message: 'We could not save your changes. Please try again.', values: { ...values, __elig: elig.join('\n') } };
  revalidatePath('/researcher', 'layout');
  revalidatePath('/participant', 'layout');
  redirect(withFlash(`/researcher/study/${id}`, publishing ? 'published' : wasLive ? 'updated' : 'draft'));
}

// US09: close or reopen a listing, then go back to the page it was done from
// with a message. RLS only lets owners update their own studies (R02); drafts
// are never changed here (they are published through the form).
export async function setStudyStatus(id: string, status: 'published' | 'closed', back?: string) {
  const supabase = await createClient();
  const { data } = await supabase.from('studies').update({ status }).eq('id', id).neq('status', 'draft').select('id');
  revalidatePath('/researcher', 'layout');
  revalidatePath('/participant', 'layout');
  if (!data?.length) redirect(safeBack(back));
  redirect(withFlash(safeBack(back), status === 'closed' ? 'closed' : 'reopened', id));
}

// US10: accept, decline or mark under review, then go back to the page it was
// done from with a message. Only `status` can change (DB trigger), and RLS only
// lets researchers update applications for their own studies (R02).
export async function setApplicationStatus(id: string, status: ApplicationStatus, back?: string) {
  const supabase = await createClient();
  const { data } = await supabase.from('applications').update({ status }).eq('id', id).select('id');
  revalidatePath('/researcher', 'layout');
  revalidatePath('/participant', 'layout');
  const to = back && back.startsWith('/researcher/') && !back.startsWith('//') ? back : '/researcher/applications';
  if (!data?.length || status === 'new') redirect(to);
  redirect(withFlash(to, status, id));
}

export async function withdrawApplication(id: string) {
  const supabase = await createClient();
  await supabase.from('applications').delete().eq('id', id);
  revalidatePath('/participant', 'layout');
}

export async function sendMessage(_: FormState, fd: FormData): Promise<FormState> {
  const v = { name: s(fd, 'name'), email: s(fd, 'email'), topic: s(fd, 'topic'), message: s(fd, 'message') };
  const errors: Record<string, string> = {};
  if (!v.name) errors.name = 'Enter your name.';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) errors.email = 'Enter a valid email address.';
  if (!ALL_TOPICS.has(v.topic)) errors.topic = 'Choose what your message is about.';
  if (v.message.length < MESSAGE_LIMITS.min) errors.message = 'Tell us a little more so we can help.';
  else if (v.message.length > MESSAGE_LIMITS.max) errors.message = `Keep your message under ${MESSAGE_LIMITS.max.toLocaleString('en-GB')} characters.`;
  if (Object.keys(errors).length) return { errors, values: v };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { error } = await supabase.from('contact_messages').insert({ ...v, user_id: user.id });
  if (error) return { message: 'We couldn’t send your message. Please try again in a moment.', values: v };
  // ok: the form swaps to a confirmation that repeats what was sent.
  return { ok: true, values: v };
}
