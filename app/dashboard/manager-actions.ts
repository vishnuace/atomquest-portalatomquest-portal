'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

type FormState = { error: string | null; success?: boolean };

async function getManagerAuth() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile || profile.role !== 'manager') return null;
  return { supabase, profile };
}

export async function updateGoalAsManager(prevState: FormState, formData: FormData): Promise<FormState> {
  const auth = await getManagerAuth();
  if (!auth) return { error: 'Not authorized' };
  const { supabase, profile } = auth;

  const goalId = formData.get('goal_id') as string;
  const title = ((formData.get('title') as string) || '').trim();
  const target_value_raw = formData.get('target_value') as string;
  const target_date_raw = formData.get('target_date') as string;
  const weightage = Number(formData.get('weightage'));

  const { data: goal } = await supabase.from('goals').select('*').eq('id', goalId).single();
  if (!goal) return { error: 'Goal not found' };

  const { data: emp } = await supabase.from('profiles').select('manager_id').eq('id', goal.employee_id).single();
  if (!emp || emp.manager_id !== profile.id) return { error: 'Not your direct report' };
  if (goal.status !== 'submitted') return { error: 'Goal must be in submitted status to edit' };

  if (!title) return { error: 'Title is required' };
  if (!Number.isFinite(weightage) || weightage < 10 || weightage > 100) {
    return { error: 'Weightage must be 10-100' };
  }

  const update: any = { title, weightage, updated_at: new Date().toISOString() };
  if (goal.uom_type === 'timeline') {
    if (target_date_raw) update.target_date = target_date_raw;
  } else if (goal.uom_type !== 'zero_based') {
    if (target_value_raw) update.target_value = Number(target_value_raw);
  }

  const { error } = await supabase.from('goals').update(update).eq('id', goalId);
  if (error) return { error: error.message };

  await supabase.from('audit_log').insert({
    entity_type: 'goal', entity_id: goalId, user_id: profile.id, action: 'manager_edited',
    after_data: update
  });

  revalidatePath(`/dashboard/review/${goal.employee_id}`);
  return { error: null, success: true };
}

export async function approveGoals(formData: FormData) {
  const auth = await getManagerAuth();
  if (!auth) return;
  const { supabase, profile } = auth;

  const employeeId = formData.get('employee_id') as string;

  const { data: emp } = await supabase.from('profiles').select('manager_id').eq('id', employeeId).single();
  if (!emp || emp.manager_id !== profile.id) return;

  const { data: cycle } = await supabase.from('cycles').select('*').eq('is_active', true).single();
  if (!cycle) return;

  const { data: goals } = await supabase.from('goals')
    .select('weightage').eq('employee_id', employeeId).eq('cycle_id', cycle.id).eq('status', 'submitted');
  const total = (goals || []).reduce((s, g: any) => s + Number(g.weightage), 0);
  if (total !== 100) return;

  await supabase.from('goals').update({ status: 'approved', is_locked: true })
    .eq('employee_id', employeeId).eq('cycle_id', cycle.id).eq('status', 'submitted');

  await supabase.from('audit_log').insert({
    entity_type: 'goal_sheet', entity_id: cycle.id, user_id: profile.id, action: 'approved',
    after_data: { employee_id: employeeId, goal_count: goals?.length || 0 }
  });

  revalidatePath('/dashboard');
  redirect('/dashboard');
}

export async function rejectGoals(formData: FormData) {
  const auth = await getManagerAuth();
  if (!auth) return;
  const { supabase, profile } = auth;

  const employeeId = formData.get('employee_id') as string;
  const comment = ((formData.get('comment') as string) || '').trim();
  if (!comment) return;

  const { data: emp } = await supabase.from('profiles').select('manager_id').eq('id', employeeId).single();
  if (!emp || emp.manager_id !== profile.id) return;

  const { data: cycle } = await supabase.from('cycles').select('*').eq('is_active', true).single();
  if (!cycle) return;

  await supabase.from('goals').update({ status: 'rejected', rework_comment: comment })
    .eq('employee_id', employeeId).eq('cycle_id', cycle.id).eq('status', 'submitted');

  await supabase.from('audit_log').insert({
    entity_type: 'goal_sheet', entity_id: cycle.id, user_id: profile.id, action: 'rejected',
    after_data: { employee_id: employeeId, comment }
  });

  revalidatePath('/dashboard');
  redirect('/dashboard');
}