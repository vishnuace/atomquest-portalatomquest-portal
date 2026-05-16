import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { EmployeeView } from './employee-view';
import { ManagerView } from './manager-view';
import { AdminView } from './admin-view';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles').select('*').eq('id', user.id).single();

  if (!profile) return <div className="p-8">Profile not found.</div>;

  if (profile.role === 'employee') return <EmployeeView profile={profile} />;
  if (profile.role === 'manager') return <ManagerView profile={profile} />;
  if (profile.role === 'admin') return <AdminView profile={profile} />;
  return <div className="p-8">Unknown role: {profile.role}</div>;
}
