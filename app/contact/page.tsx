import { redirect } from 'next/navigation';
import { createClient, getAuthUser } from '@/lib/supabase/server';
import { SiteHeader } from '@/components/SiteHeader';
import { MobileTabs } from '@/components/MobileTabs';
import { ContactForm } from './ContactForm';
import { NAV } from '@/lib/nav';

// Contact Us, for both roles: the header, tabs, topics and quick answers
// follow the signed-in account's role.
export default async function Contact() {
  const supabase = await createClient();
  const user = await getAuthUser(supabase);
  if (!user) redirect('/login');
  const { data: p } = await supabase.from('profiles').select('role, first_name, last_name').eq('id', user.id).single();
  const role = p?.role === 'researcher' ? 'researcher' : 'participant';
  const nav = NAV[role];
  return (
    <>
      <SiteHeader items={nav.items} signedIn />
      <ContactForm
        role={role}
        firstName={p?.first_name ?? ''}
        name={`${p?.first_name ?? ''} ${p?.last_name ?? ''}`.trim()}
        email={user.email ?? ''}
      />
      <MobileTabs items={nav.tabs} />
    </>
  );
}
