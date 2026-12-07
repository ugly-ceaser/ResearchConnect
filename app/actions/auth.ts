'use server';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { asRole, homeFor, joinTarget, roleFromAccessToken } from '@/lib/role';
import { createAdminClient } from '@/lib/supabase/admin';
import { coolingDown, sendMail } from '@/lib/mail/mailer';
import { confirmSignupEmail, resetPasswordEmail } from '@/lib/mail/templates';
import { siteUrl } from '@/lib/site';
import {
  type FormState, isEmail, toIsoDate, validateLogin, validatePasswordReset, validateRegister,
} from '@/lib/validation';

// The live server's own address, never localhost there (lib/site.ts).
const SITE = siteUrl();
const str = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
// Links in the app's own emails go to /auth/confirm, which verifies the token.
const emailLink = (hash: string, type: 'signup' | 'magiclink' | 'recovery') =>
  `${SITE}/auth/confirm?token_hash=${encodeURIComponent(hash)}&type=${type}`;

// The admin client needs SUPABASE_SERVICE_ROLE_KEY. If it is missing, show a
// message on the form instead of crashing the page.
function getAdmin() {
  try { return createAdminClient(); } catch (e) { console.error(String(e)); return null; }
}
const UNAVAILABLE = 'Sorry, this isn’t working right now. Please try again later.';

// How sign-up and reset emails work: the auth admin API creates the account /
// the one-time link WITHOUT sending anything, and the app emails the link
// itself over SMTP (lib/mail). Supabase's mailer and its email rate limit are
// never used. "Confirm email" stays on in Supabase, so unconfirmed accounts
// still cannot log in.

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  const v = { email: str(fd, 'email'), password: String(fd.get('password') ?? '') };
  const errors = validateLogin(v);
  if (Object.keys(errors).length) return { errors, values: { email: v.email } };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(v);
  // Supabase only reports "not confirmed" after the password has been checked,
  // so saying so reveals nothing to someone guessing passwords. The page
  // shows a "confirm your email first" box with a resend button.
  if (error?.code === 'email_not_confirmed')
    return { code: 'email_not_confirmed', values: { email: v.email } };
  // One message for every other failure, so attackers cannot tell which half was wrong (R01).
  if (error || !data.user)
    return { errors: { password: 'Incorrect email or password. Please try again.' }, values: { email: v.email } };

  // Role from the token just issued (R3); query only if the claim is missing.
  const role = roleFromAccessToken(data.session?.access_token)
    ?? asRole((await supabase.from('profiles').select('role').eq('id', data.user.id).single()).data?.role);
  // From a landing page "Join" button: participants go straight to that
  // study's Express interest page. Researchers can't apply, so they go home.
  const next = joinTarget(fd.get('next'));
  redirect(role !== 'researcher' && next ? next : homeFor(role));
}

export async function signUp(_: FormState, fd: FormData): Promise<FormState> {
  const role = str(fd, 'role') === 'researcher' ? 'researcher' : 'participant';
  // Read only the fields that belong to the chosen role, so anything sent for
  // the other role is ignored, not stored (R07).
  const shared = ['first_name', 'last_name', 'email', 'username'];
  const own = role === 'researcher' ? ['position', 'department'] : ['date_of_birth', 'level_of_study', 'field_of_study'];
  const values: Record<string, string> = { role, ...Object.fromEntries([...shared, ...own].map((k) => [k, str(fd, k)])) };
  const password = String(fd.get('password') ?? '');
  const confirm_password = String(fd.get('confirm_password') ?? '');
  const consent = fd.get('terms') === 'on';
  const errors = validateRegister({ ...values, password, confirm_password }, consent);
  if (Object.keys(errors).length) return { errors, values };

  // Researchers: Position and Department go in the existing profile columns.
  const profile = role === 'researcher'
    ? { date_of_birth: '', level_of_study: values.position, field_of_study: values.department }
    : { date_of_birth: toIsoDate(values.date_of_birth), level_of_study: values.level_of_study, field_of_study: values.field_of_study };
  const admin = getAdmin();
  if (!admin) return { message: UNAVAILABLE, values };
  const { data, error } = await admin.auth.admin.generateLink({
    type: 'signup',
    email: values.email,
    password,
    options: {
      // The handle_new_user trigger builds the profile from this metadata.
      data: {
        role,
        first_name: values.first_name,
        last_name: values.last_name,
        username: values.username,
        ...profile,
        privacy_accepted: 'true',
      },
    },
  });
  if (error || !data.properties?.hashed_token) {
    const msg = error?.message ?? '';
    if (error?.code === 'email_exists' || /already (been )?registered|already exists/i.test(msg))
      return { errors: { email: 'An account with this email already exists. Try logging in.' }, values };
    if (/database error/i.test(msg))
      return { errors: { username: 'That username is already taken. Please choose another.' }, values };
    console.error('signUp: generateLink failed', error?.code, msg);
    return { message: 'We could not create your account. Please try again.', values };
  }

  try {
    await sendMail(confirmSignupEmail(values.email, emailLink(data.properties.hashed_token, 'signup'), SITE, values.first_name));
  } catch (e) {
    // No email means no way to confirm: remove the account so the person can
    // simply try again with the same email and username.
    console.error('signUp: sending the confirmation email failed', e);
    await admin.auth.admin.deleteUser(data.user.id);
    return { message: 'Your details are fine, but we couldn’t send the confirmation email just now. Please try again in a few minutes.', values };
  }
  coolingDown('confirm', values.email); // start the resend cooldown
  // The register page swaps the form for a "Check your inbox" view.
  return { ok: true, message: 'We have sent you a confirmation link.', values: { email: values.email } };
}

// Resend the sign-up confirmation email from the "Check your inbox" view.
// A one-time sign-in link also confirms the email when it is used. It is only
// sent to accounts that exist and are still unconfirmed; the reply is the same
// either way, so this cannot be used to find out who has an account.
export async function resendConfirmation(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, 'email');
  if (!isEmail(email)) return { message: 'We could not resend the email. Please register again.' };
  if (coolingDown('confirm', email)) return { message: 'Please wait a minute before asking for another email.', values: { email } };
  const sent: FormState = { ok: true, message: 'Sent again. It can take a few minutes to arrive.', values: { email } };

  const admin = getAdmin();
  if (!admin) return { message: UNAVAILABLE, values: { email } };
  // For an unknown email this fails: the profile trigger refuses an account
  // without privacy consent, so nothing is created.
  const { data, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email });
  if (error || !data.properties?.hashed_token || data.user.email_confirmed_at) return sent;
  try {
    await sendMail(confirmSignupEmail(email, emailLink(data.properties.hashed_token, 'magiclink'), SITE, data.user.user_metadata?.first_name));
  } catch (e) {
    console.error('resendConfirmation: sending failed', e);
    return { message: 'We could not resend the email. Please try again shortly.', values: { email } };
  }
  return sent;
}

export async function requestReset(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, 'email');
  if (!isEmail(email)) return { errors: { email: 'Enter a valid email address, for example name@uni.ac.uk.' }, values: { email } };
  // Same answer whether or not the account exists, and whether or not an
  // email was actually sent (cooldown, unknown address).
  const reply: FormState = { ok: true, message: 'If an account exists for that email, a reset link will arrive within a few minutes.', values: { email } };
  if (coolingDown('reset', email)) return reply;
  const admin = getAdmin();
  if (!admin) return { message: UNAVAILABLE, values: { email } };
  const { data, error } = await admin.auth.admin.generateLink({ type: 'recovery', email });
  if (error || !data.properties?.hashed_token) return reply; // no such account
  try {
    await sendMail(resetPasswordEmail(email, emailLink(data.properties.hashed_token, 'recovery'), SITE));
  } catch (e) {
    console.error('requestReset: sending failed', e);
  }
  return reply;
}

export async function updatePassword(_: FormState, fd: FormData): Promise<FormState> {
  const password = String(fd.get('password') ?? '');
  const confirm = String(fd.get('confirm_password') ?? '');
  const errors = validatePasswordReset(password, confirm);
  if (Object.keys(errors).length) return { errors };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { message: 'We could not update your password. Request a new reset link and try again.' };
  redirect('/login');
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/');
}
