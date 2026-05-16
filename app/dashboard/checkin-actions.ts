'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

type FormState = { error: string | null; success?: boolean };

export async function upsertAchievement(prevState: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const goalId = formData.get('goal_id') as string;
  const quarter = formData.get('quarter') as string;
  const actualValueRaw = (formData.get('actual_value') as string) || '';
  const actualDateRaw = (formData.get('actual_date') as string) || '';
  const status = formData.get('status') as string;

  const { data: goal } = await supabase.from('goals').select('*').eq('id', goalId).single();
  if (!goal) return { error: 'Goal not found' };
  if (goal.employee_id !== user.id) return { error: 'Not your goal' };
  if (goal.status !== 'approved') return { error: 'Goal must be approved' };
  if (!['Q1','Q2','Q3','Q4'].includes(quarter)) return { error: 'Invalid quarter' };
  if (!['not_started','on_track','completed'].includes(status)) return { error: 'Invalid status' };

  let actual_value: number | null = null;
  let actual_date: string | null = null;

  if (goal.uom_type === 'timeline') {
    if (actualDateRaw) actual_date = actualDateRaw;
  } else if (goal.uom_type === 'zero_based') {
    if (actualValueRaw !== '') {
      const n = Number(actualValueRaw);
      if (!Number.isFinite(n)) return { error: 'Invalid actual value' };
      actual_value = n;
    }
  } else {
    if (actualValueRaw !== '') {
      const n = Number(actualValueRaw);
      if (!Number.isFinite(n)) return { error: 'Invalid actual value' };
      actual_value = n;
    }
  }

  const { data: existing } = await supabase.from('achievements').select('*').eq('goal_id', goalId).eq('quarter', quarter).maybeSingle();

  if (existing) {
    const { error } = await supabase.from('achievements').update({
      actual_value, actual_date, status, updated_at: new Date().toISOString()
    }).eq('id', existing.id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from('achievements').insert({
      goal_id: goalId, quarter, actual_value, actual_date, status
    });
    if (error) return { error: error.message };
  }

  await supabase.from('audit_log').insert({
    entity_type: 'achievement', entity_id: goalId, user_id: user.id, action: 'checkin_updated',
    after_data: { quarter, status, actual_value, actual_date }
  });

  revalidatePath('/dashboard');
  return { error: null, success: true };
}

export async function upsertCheckInComment(prevState: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile || profile.role !== 'manager') return { error: 'Not authorized' };

  const goalId = formData.get('goal_id') as string;
  const quarter = formData.get('quarter') as string;
  const comment = ((formData.get('comment') as string) || '').trim();

  const { data: goal } = await supabase.from('goals').select('*').eq('id', goalId).single();
  if (!goal) return { error: 'Goal not found' };

  const { data: emp } = await supabase.from('profiles').select('manager_id').eq('id', goal.employee_id).single();
  if (!emp || emp.manager_id !== profile.id) return { error: 'Not your direct report' };

  const { data: existing } = await supabase.from('check_ins').select('*').eq('goal_id', goalId).eq('quarter', quarter).maybeSingle();

  if (existing) {
    await supabase.from('check_ins').update({ comment, manager_id: profile.id }).eq('id', existing.id);
  } else {
    await supabase.from('check_ins').insert({ goal_id: goalId, quarter, manager_id: profile.id, comment });
  }

  await supabase.from('audit_log').insert({
    entity_type: 'check_in', entity_id: goalId, user_id: profile.id, action: 'comment_saved',
    after_data: { quarter, comment }
  });

  revalidatePath(`/dashboard/checkin-view/${goal.employee_id}`);
  return { error: null, success: true };
}