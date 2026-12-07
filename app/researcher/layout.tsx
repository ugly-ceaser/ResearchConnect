import { Suspense } from 'react';
import { SiteHeader } from '@/components/SiteHeader';
import { MobileTabs } from '@/components/MobileTabs';
import { FlashToast } from '@/components/researcher/FlashToast';
import { NAV } from '@/lib/nav';

export default function ResearcherLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader items={[...NAV.researcher.items]} signedIn />
      {children}
      <MobileTabs items={[...NAV.researcher.tabs]} />
      {/* Confirms study actions (published, saved, closed...). */}
      <Suspense><FlashToast /></Suspense>
    </>
  );
}
