import { SiteHeader } from '@/components/SiteHeader';
import { MobileTabs } from '@/components/MobileTabs';
import { NAV } from '@/lib/nav';

export default function ParticipantLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader items={[...NAV.participant.items]} signedIn />
      {children}
      <MobileTabs items={[...NAV.participant.tabs]} />
    </>
  );
}
