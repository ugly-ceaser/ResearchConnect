// The site's public address, used to build the links in the app's own emails
// (confirm account, reset password). Getting this wrong sends people to
// localhost, so it is worked out in order of trust:
//  1. NEXT_PUBLIC_SITE_URL, if it is set to a real (non-localhost) address,
//     e.g. a custom domain.
//  2. On Vercel production: the project's production domain, which Vercel
//     provides automatically (VERCEL_PROJECT_PRODUCTION_URL).
//  3. On a Vercel preview deployment: that deployment's own address (VERCEL_URL).
//  4. Local development: NEXT_PUBLIC_SITE_URL or http://localhost:3000.
// The request's Host header is never used, so a forged header can't make the
// app email someone a link to another site.
const isLocal = (u: string) => /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:|\/|$)/i.test(u);
const trim = (u: string) => u.replace(/\/+$/, '');

export function siteUrl(): string {
  const env = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (env && !isLocal(env)) return trim(env);
  if (process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL)
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return trim(env || 'http://localhost:3000');
}
