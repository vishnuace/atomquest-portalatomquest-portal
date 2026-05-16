'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function unlockGoals(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile || profile.role !== 'admin') return;

  const employeeId = formData.get('employee_id') as string;
  const { data: cycle } = await supabase.from('cycles').select('*').eq('is_active', true).single();
  if (!cycle) return;

  await supabase.from('goals').update({ status: 'draft', is_locked: false, rework_comment: null })
    .eq('employee_id', employeeId).eq('cycle_id', cycle.id);

  await supabase.from('audit_log').insert({
    entity_type: 'goal_sheet', entity_id: cycle.id, user_id: user.id, action: 'admin_unlocked',
    after_data: { employee_id: employeeId }
  });

  revalidatePath('/dashboard');
}