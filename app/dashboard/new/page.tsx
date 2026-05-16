import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { GoalForm } from '../goal-form';

export default async function NewGoalPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile || profile.role !== 'employee') redirect('/dashboard');

  const { data: thrustAreas } = await supabase.from('thrust_areas').select('*').order('name');

  return <GoalForm thrustAreas={thrustAreas || []} />;
}
