import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { MobileTabs } from '@/components/MobileTabs';
import { sessionNav } from '@/lib/session-nav';
import { TestingForm } from './TestingForm';

export const metadata: Metadata = { title: 'Help us test ResearchConnect' };

// Public usability test form (Log Task 3, usability testing plan). Testers
// open it from a shared link; no account is needed to send answers.
export default async function Testing() {
  const nav = await sessionNav();
  return (
    <>
      <SiteHeader items={nav?.items} signedIn={Boolean(nav)} />
      <TestingForm />
      {nav && <MobileTabs items={nav.tabs} />}
    </>
  );
}
