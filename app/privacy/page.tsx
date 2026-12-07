import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { MobileTabs } from '@/components/MobileTabs';
import { sessionNav } from '@/lib/session-nav';

const SECTIONS = [
  ['What we collect', 'Your name, university email, course and year, and the applications you make. We do not collect anything else to match you with studies.'],
  ['Who sees it', 'Only the researcher running a study you apply to can see your application details. Other researchers and participants cannot.'],
  ['Applying is not consenting', 'Expressing interest only tells a researcher you are keen. Informed consent is collected separately by the researcher before any data is gathered.'],
  ['Your choices', 'You can withdraw an application, update your details or ask for your account to be deleted at any time from My Account.'],
];

// US02. Wording is a draft until the team agrees the final privacy text (Log Task 4, section 5).
export default async function Privacy() {
  const nav = await sessionNav();
  return (
    <>
      <SiteHeader items={nav?.items} signedIn={Boolean(nav)} />
      <main className="page">
        <h1>Privacy and Consent</h1>
        <p className="mt-3 text-[clamp(17px,1.8vw,25px)]">How ResearchConnect handles your information.</p>
        <div className="card mt-8 grid gap-7">
          {SECTIONS.map(([h, t]) => (
            <section key={h}><h2 className="font-semibold">{h}</h2><p className="mt-2 text-[22px]">{t}</p></section>
          ))}
          <div className="rounded-[20px] bg-lav p-6">
            <b>Questions about your data?</b>
            <p className="mt-1">Contact your university research ethics office. This is a student project using fictional data.</p>
          </div>
        </div>
        {nav
          ? <Link href={nav.items[0].href} className="mt-6 inline-block font-medium text-brand underline">Back to {nav.items[0].label}</Link>
          : <Link href="/register" className="mt-6 inline-block font-medium text-brand underline">Back to sign up</Link>}
      </main>
      {nav && <MobileTabs items={nav.tabs} />}
    </>
  );
}
