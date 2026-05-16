'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

type FormState = { error: string | null };

export async function upsertGoal(prevState: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile || profile.role !== 'employee') return { error: 'Only employees can manage goals' };

  const { data: cycle } = await supabase.from('cycles').select('*').eq('is_active', true).single();
  if (!cycle) return { error: 'No active cycle' };

  const id = formData.get('id') as string | null;
  const title = ((formData.get('title') as string) || '').trim();
  const description = ((formData.get('description') as string) || '').trim() || null;
  const thrust_area_id = formData.get('thrust_area_id') as string;
  const uom_type = formData.get('uom_type') as string;
  const target_value_raw = formData.get('target_value') as string;
  const target_date_raw = formData.get('target_date') as string;
  const weightage = Number(formData.get('weightage'));

  if (!title) return { error: 'Title is required' };
  if (!thrust_area_id) return { error: 'Thrust area is required' };
  if (!Number.isFinite(weightage) || weightage < 10 || weightage > 100) {
    return { error: 'Weightage must be between 10 and 100' };
  }

  let target_value: number | null = null;
  let target_date: string | null = null;

  if (uom_type === 'timeline') {
    if (!target_date_raw) return { error: 'Target date is required for timeline goals' };
    target_date = target_date_raw;
  } else if (uom_type === 'zero_based') {
    target_value = 0;
  } else {
    if (!target_value_raw) return { error: 'Target value is required' };
    target_value = Number(target_value_raw);
    if (!Number.isFinite(target_value)) return { error: 'Target must be a number' };
  }

  if (id) {
    const { data: existing } = await supabase.from('goals').select('*').eq('id', id).eq('employee_id', profile.id).single();
    if (!existing) return { error: 'Goal not found' };
    if (existing.status !== 'draft' && existing.status !== 'rejected') {
      return { error: 'Cannot edit goal in current status' };
    }

    const { data: otherGoals } = await supabase.from('goals').select('weightage')
      .eq('employee_id', profile.id).eq('cycle_id', cycle.id).neq('id', id);
    const otherSum = (otherGoals || []).reduce((s, g: any) => s + Number(g.weightage), 0);
    if (otherSum + weightage > 100) {
      return { error: `Total weightage would exceed 100% (others: ${otherSum}%, this: ${weightage}%)` };
    }

    const { error } = await supabase.from('goals').update({
      title, description, thrust_area_id, uom_type, target_value, target_date, weightage,
      status: 'draft', rework_comment: null, updated_at: new Date().toISOString()
    }).eq('id', id);

    if (error) return { error: error.message };

    await supabase.from('audit_log').insert({
      entity_type: 'goal', entity_id: id, user_id: profile.id, action: 'updated',
      after_data: { title, weightage }
    });
  } else {
    const { data: existingGoals } = await supabase.from('goals').select('weightage')
      .eq('employee_id', profile.id).eq('cycle_id', cycle.id);
    if ((existingGoals?.length || 0) >= 8) return { error: 'Maximum 8 goals allowed' };
    const currentSum = (existingGoals || []).reduce((s, g: any) => s + Number(g.weightage), 0);
    if (currentSum + weightage > 100) {
      return { error: `Total weightage would exceed 100% (existing: ${currentSum}%, new: ${weightage}%)` };
    }

    const { data: newGoal, error } = await supabase.from('goals').insert({
      employee_id: profile.id, cycle_id: cycle.id, thrust_area_id,
      title, description, uom_type, target_value, target_date, weightage, status: 'draft'
    }).select().single();

    if (error) return { error: error.message };

    await supabase.from('audit_log').insert({
      entity_type: 'goal', entity_id: newGoal.id, user_id: profile.id, action: 'created',
      after_data: { title, weightage }
    });
  }

  revalidatePath('/dashboard');
  redirect('/dashboard');
}

export async function deleteGoal(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const id = formData.get('id') as string;
  const { data: goal } = await supabase.from('goals').select('*').eq('id', id).single();
  if (!goal || goal.employee_id !== user.id) return;
  if (goal.status !== 'draft' && goal.status !== 'rejected') return;

  await supabase.from('goals').delete().eq('id', id);
  await supabase.from('audit_log').insert({
    entity_type: 'goal', entity_id: id, user_id: user.id, action: 'deleted',
    before_data: { title: goal.title }
  });

  revalidatePath('/dashboard');
}

export async function submitForApproval() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { data: cycle } = await supabase.from('cycles').select('*').eq('is_active', true).single();
  if (!cycle) return;

  const { data: goals } = await supabase
    .from('goals').select('*')
    .eq('employee_id', user.id).eq('cycle_id', cycle.id);

  const total = (goals || []).reduce((s, g: any) => s + Number(g.weightage), 0);
  if (total !== 100) return;
  if ((goals || []).length === 0) return;

  await supabase.from('goals').update({ status: 'submitted' })
    .eq('employee_id', user.id).eq('cycle_id', cycle.id)
    .in('status', ['draft', 'rejected']);

  await supabase.from('audit_log').insert({
    entity_type: 'goal_sheet', entity_id: cycle.id, user_id: user.id, action: 'submitted',
    after_data: { goal_count: goals?.length || 0 }
  });

  revalidatePath('/dashboard');
}
