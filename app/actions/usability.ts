'use server';
import { createClient } from '@/lib/supabase/server';
import type { FormState } from '@/lib/validation';
import { DEVICES, EASE, FACULTIES, GROUPS, LEVELS, LIMITS, MODES, OUTCOMES, TASKS, type Group, type TaskAnswer } from '@/lib/usability';

const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const has = (list: readonly (string | { value: string })[], v: string) =>
  list.some((x) => (typeof x === 'string' ? x : x.value) === v);

// Anonymous usability feedback (/testing). No account is needed and nothing
// that identifies the person is asked for. The table accepts new rows only:
// no one can read responses back through the public API (see migration 0007).
export async function sendUsability(_: FormState, fd: FormData): Promise<FormState> {
  // Hidden field that people never see or fill: a filled one means a bot.
  if (s(fd, 'website')) return { ok: true };

  const values: Record<string, string> = {};
  fd.forEach((v, k) => { if (typeof v === 'string' && k !== 'website' && !k.startsWith('$')) values[k] = v; });
  const errors: Record<string, string> = {};

  const group = s(fd, 'group');
  if (!has(GROUPS, group)) errors.group = 'Choose how you would use ResearchConnect.';
  const level = s(fd, 'level');
  if (!has(LEVELS, level)) errors.level = 'Choose your level of study.';
  const faculty = s(fd, 'faculty');
  if (!has(FACULTIES, faculty)) errors.faculty = 'Choose your faculty.';
  const device = s(fd, 'device');
  if (!has(DEVICES, device)) errors.device = 'Choose the device you used.';
  const mode = s(fd, 'mode');
  if (!has(MODES, mode)) errors.mode = 'Say whether a team member was with you.';

  const tasks: TaskAnswer[] = [];
  if (has(GROUPS, group)) {
    for (const t of TASKS[group as Group]) {
      const outcome = s(fd, `${t.id}_outcome`);
      const ease = s(fd, `${t.id}_ease`);
      const comment = s(fd, `${t.id}_comment`);
      if (!has(OUTCOMES, outcome)) errors[`${t.id}_outcome`] = 'Choose how this task went.';
      if (ease && !has(EASE, ease)) errors[`${t.id}_ease`] = 'Choose how easy it was.';
      if (comment.length > LIMITS.comment) errors[`${t.id}_comment`] = `Keep this under ${LIMITS.comment.toLocaleString('en-GB')} characters.`;
      tasks.push({ task: t.id, outcome, ease: ease ? EASE.indexOf(ease as (typeof EASE)[number]) + 1 : null, comment });
    }
  }

  const overall = s(fd, 'overall');
  if (overall && !has(EASE, overall)) errors.overall = 'Choose an overall rating.';
  const wentWell = s(fd, 'went_well');
  const improve = s(fd, 'improve');
  if (wentWell.length > LIMITS.text) errors.went_well = `Keep this under ${LIMITS.text.toLocaleString('en-GB')} characters.`;
  if (improve.length > LIMITS.text) errors.improve = `Keep this under ${LIMITS.text.toLocaleString('en-GB')} characters.`;
  if (fd.get('consent') !== 'on') errors.consent = 'Tick the box to agree before sending.';

  if (Object.keys(errors).length) return { errors, values };

  const supabase = await createClient();
  const { error } = await supabase.from('usability_responses').insert({
    user_group: group,
    level_of_study: level,
    faculty,
    device,
    session_mode: mode,
    consent: true,
    tasks,
    overall_rating: overall ? EASE.indexOf(overall as (typeof EASE)[number]) + 1 : null,
    went_well: wentWell || null,
    improve: improve || null,
  });
  if (error) return { message: 'We couldn’t save your answers. Please try again in a moment.', values };
  return { ok: true };
}
