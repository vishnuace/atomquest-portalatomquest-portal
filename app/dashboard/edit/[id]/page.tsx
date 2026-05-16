import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { GoalForm } from '../../goal-form';

export default async function EditGoalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: goal } = await supabase.from('goals').select('*').eq('id', id).single();
  if (!goal || goal.employee_id !== user.id) redirect('/dashboard');

  const { data: thrustAreas } = await supabase.from('thrust_areas').select('*').order('name');

  return <GoalForm thrustAreas={thrustAreas || []} initial={goal} />;
}