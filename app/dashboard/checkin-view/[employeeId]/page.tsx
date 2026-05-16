import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { ManagerCheckinClient } from './manager-checkin-client';

export default async function ManagerCheckinPage({ params }: { params: Promise<{ employeeId: string }> }) {
  const { employeeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile || profile.role !== 'manager') redirect('/dashboard');

  const { data: emp } = await supabase.from('profiles').select('*').eq('id', employeeId).single();
  if (!emp || emp.manager_id !== profile.id) redirect('/dashboard');

  const { data: cycle } = await supabase.from('cycles').select('*').eq('is_active', true).single();
  const { data: goals } = await supabase
    .from('goals').select('*, thrust_areas(name)')
    .eq('employee_id', employeeId).eq('cycle_id', cycle?.id)
    .eq('status', 'approved').order('created_at');

  const goalIds = (goals || []).map((g: any) => g.id);
  const { data: achievements } = goalIds.length
    ? await supabase.from('achievements').select('*').in('goal_id', goalIds)
    : { data: [] };
  const { data: checkIns } = goalIds.length
    ? await supabase.from('check_ins').select('*').in('goal_id', goalIds)
    : { data: [] };

  return <ManagerCheckinClient employee={emp} goals={goals || []} achievements={achievements || []} checkIns={checkIns || []} />;
}