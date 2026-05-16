import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { ReviewClient } from './review-client';

export default async function ReviewPage({ params }: { params: Promise<{ employeeId: string }> }) {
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
    .eq('employee_id', employeeId).eq('cycle_id', cycle?.id).order('created_at');

  return <ReviewClient employee={emp} goals={goals || []} cycle={cycle} />;
}