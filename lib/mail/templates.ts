import 'server-only';
import type { Mail } from './mailer';

// Branded emails in the app's sticker style. Built for email clients: tables
// and inline styles; the shadows and the wordmark font are progressive
// (Outlook shows flat borders and Georgia). Each email has a plain-text part.

const C = { page: '#F8F5FE', lav: '#E9DDFF', ink: '#272331', brand: '#8649D2', btn: '#7440BC', cream: '#F9F3E7', muted: '#625E6E' };
const SANS = 'Roboto, Arial, Helvetica, sans-serif';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

interface Layout {
  title: string; preview: string; sticker: string; heading: string; accent: string;
  intro: string; button: string; url: string; boxTitle: string; boxBody: string; footer: string; site: string;
}

function layout(p: Layout) {
  const url = esc(p.url);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">
<title>${esc(p.title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Gurajada&amp;family=Roboto:wght@400;700;900&amp;display=swap" rel="stylesheet">
<style>
  body{margin:0;padding:0;background:${C.page}}
  @media (max-width:620px){.card{padding:28px 22px!important;border-radius:20px!important}.h1{font-size:30px!important}.btn a{display:block!important}}
</style>
</head>
<body style="margin:0;padding:0;background:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${esc(p.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.page};"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
  <tr><td style="padding:0 4px 20px 4px;font-family:'Gurajada',Georgia,serif;font-size:40px;line-height:1;color:${C.brand};">ResearchConnect</td></tr>
  <tr><td class="card" style="background:#FFFFFF;border:2px solid ${C.ink};border-radius:24px;padding:40px 40px 36px 40px;box-shadow:6px 6px 0 ${C.ink};font-family:${SANS};color:${C.ink};">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
      <td style="background:${C.cream};border:2px solid ${C.ink};border-radius:999px;padding:6px 16px;font-size:14px;font-weight:700;color:${C.ink};box-shadow:3px 3px 0 ${C.ink};">${esc(p.sticker)}</td>
    </tr></table>
    <h1 class="h1" style="margin:24px 0 0 0;font-size:36px;line-height:1.05;font-weight:900;letter-spacing:-1px;color:${C.ink};">${esc(p.heading)} <span style="color:${C.brand};">${esc(p.accent)}</span></h1>
    <p style="margin:16px 0 0 0;font-size:17px;line-height:1.6;color:${C.ink};">${p.intro}</p>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" class="btn" style="margin:28px 0 0 0;"><tr>
      <td align="center" bgcolor="${C.btn}" style="border:2px solid ${C.ink};border-radius:10px;box-shadow:4px 4px 0 ${C.ink};">
        <a href="${url}" target="_blank" style="display:inline-block;padding:15px 30px;font-family:${SANS};font-size:18px;font-weight:700;line-height:1.2;color:${C.cream};text-decoration:none;border-radius:10px;">${esc(p.button)}</a>
      </td>
    </tr></table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:32px 0 0 0;background:${C.lav};border:2px solid ${C.ink};border-radius:16px;"><tr>
      <td style="padding:18px 20px;font-size:16px;line-height:1.5;color:${C.ink};"><strong style="font-weight:700;">${esc(p.boxTitle)}</strong><br>${p.boxBody}</td>
    </tr></table>
    <p style="margin:28px 0 0 0;font-size:14px;line-height:1.5;color:${C.muted};">Button not working? Copy and paste this link into your browser:<br>
      <a href="${url}" style="color:${C.btn};word-break:break-all;">${url}</a></p>
  </td></tr>
  <tr><td style="padding:24px 8px 0 8px;font-family:${SANS};font-size:13px;line-height:1.6;color:${C.muted};">
    ${p.footer}<br><br>
    <a href="${esc(p.site)}/privacy" style="color:${C.btn};font-weight:700;">How we use your information</a>&nbsp;·&nbsp; ResearchConnect is a student project.
  </td></tr>
</table>
</td></tr></table>
</body>
</html>`;
}

export function confirmSignupEmail(to: string, url: string, site: string, firstName?: string): Mail {
  const hi = firstName ? `Hi ${esc(firstName)}, thanks` : 'Thanks';
  return {
    to,
    subject: 'Confirm your ResearchConnect account',
    html: layout({
      title: 'Confirm your ResearchConnect account',
      preview: 'One click to activate your account and start finding studies.',
      sticker: 'Almost there', heading: 'Confirm your', accent: 'email.',
      intro: `${hi} for joining ResearchConnect. Confirm that <strong style="font-weight:700;">${esc(to)}</strong> is yours and your account is ready to go.`,
      button: 'Confirm my email', url,
      boxTitle: 'What happens next?',
      boxBody: 'You’ll be signed in and taken straight to your area: Browse Studies if you joined as a participant, or your Dashboard if you’re a researcher.',
      footer: `You’re getting this email because someone signed up to ResearchConnect with ${esc(to)}. If that wasn’t you, ignore this email: the account won’t be activated without this link.`,
      site,
    }),
    text: [
      `${firstName ? `Hi ${firstName}, thanks` : 'Thanks'} for joining ResearchConnect.`,
      '', `Confirm your email address (${to}) by opening this link:`, url,
      '', 'You’ll be signed in and taken straight to your area.',
      '', 'If you didn’t sign up, ignore this email: the account won’t be activated without this link.',
    ].join('\n'),
  };
}

export function resetPasswordEmail(to: string, url: string, site: string): Mail {
  return {
    to,
    subject: 'Reset your ResearchConnect password',
    html: layout({
      title: 'Reset your ResearchConnect password',
      preview: 'Choose a new password for your ResearchConnect account.',
      sticker: 'No stress', heading: 'Reset your', accent: 'password.',
      intro: `We got a request to reset the password for <strong style="font-weight:700;">${esc(to)}</strong>. Click below to choose a new one.`,
      button: 'Choose a new password', url,
      boxTitle: 'Your new password',
      boxBody: 'Use 8 to 16 characters, including at least one number.',
      footer: 'Didn’t ask for this? You can ignore this email. Your password stays the same unless you use the link above.',
      site,
    }),
    text: [
      `We got a request to reset the password for ${to}.`,
      '', 'Choose a new password by opening this link:', url,
      '', 'Use 8 to 16 characters, including at least one number.',
      '', 'Didn’t ask for this? Ignore this email. Your password stays the same.',
    ].join('\n'),
  };
}
