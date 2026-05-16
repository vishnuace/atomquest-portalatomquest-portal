import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile || profile.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { data: cycle } = await supabase.from('cycles').select('*').eq('is_active', true).single();

  const { data: rows } = await supabase.from('goals').select(`
    id, title, weightage, uom_type, target_value, target_date, status,
    profiles!goals_employee_id_fkey(full_name, email),
    thrust_areas(name),
    achievements(quarter, actual_value, actual_date, status)
  `).eq('cycle_id', cycle?.id);

  const header = ['Employee','Email','Thrust Area','Goal','UoM','Target','Weightage %','Goal Status','Q1 Actual','Q1 Status','Q2 Actual','Q2 Status','Q3 Actual','Q3 Status','Q4 Actual','Q4 Status'];
  const lines = [header.join(',')];

  for (const r of (rows || [])) {
    const emp: any = (r as any).profiles;
    const ta: any = (r as any).thrust_areas;
    const target = r.uom_type === 'timeline' ? r.target_date : r.uom_type === 'zero_based' ? '0' : r.target_value;
    const achs = (r as any).achievements || [];
    const q = (qx: string) => {
      const a = achs.find((x: any) => x.quarter === qx);
      return [a?.actual_value ?? a?.actual_date ?? '', a?.status || ''];
    };
    const [q1a,q1s] = q('Q1'); const [q2a,q2s] = q('Q2');
    const [q3a,q3s] = q('Q3'); const [q4a,q4s] = q('Q4');

    const row = [emp?.full_name||'', emp?.email||'', ta?.name||'', r.title, r.uom_type, target??'', r.weightage, r.status, q1a, q1s, q2a, q2s, q3a, q3s, q4a, q4s]
      .map(v => { const s = String(v ?? ''); return (s.includes(',') || s.includes('"')) ? `"${s.replace(/"/g, '""')}"` : s; });
    lines.push(row.join(','));
  }

  return new NextResponse(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="atomquest-export-${new Date().toISOString().slice(0,10)}.csv"`
    }
  });
}