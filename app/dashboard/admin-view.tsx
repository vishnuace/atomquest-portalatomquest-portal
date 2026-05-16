import { createClient } from '@/lib/supabase/server';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Users, Target, CheckCircle2, Download, ShieldCheck, Activity, BarChart3, AlertCircle, Unlock } from 'lucide-react';
import { unlockGoals } from './admin-actions';
import { StatCard, PHASE_STYLES } from './ui-bits';

export async function AdminView({ profile }: { profile: any }) {
  const supabase = await createClient();
  const { data: cycle } = await supabase.from('cycles').select('*').eq('is_active', true).single();

  const { data: allProfiles } = await supabase.from('profiles').select('*').order('full_name');
  const { data: allGoals } = await supabase.from('goals').select('*').eq('cycle_id', cycle?.id);
  const { data: allCheckIns } = await supabase.from('check_ins').select('goal_id, quarter');
  const { data: auditLog } = await supabase.from('audit_log').select('*, profiles(full_name)').order('created_at', { ascending: false }).limit(15);

  const employees = (allProfiles || []).filter((p: any) => p.role === 'employee');
  const employeeStats = employees.map((e: any) => {
    const goals = (allGoals || []).filter((g: any) => g.employee_id === e.id);
    const submitted = goals.filter((g: any) => g.status === 'submitted').length;
    const approved = goals.filter((g: any) => g.status === 'approved').length;
    const totalWeightage = goals.reduce((s: number, g: any) => s + Number(g.weightage), 0);
    let phase = 'Not started';
    if (goals.length === 0) phase = 'Not started';
    else if (approved === goals.length) phase = 'Tracking';
    else if (submitted > 0) phase = 'Pending approval';
    else phase = 'Drafting';
    const goalIds = goals.map((g: any) => g.id);
    const q1Done = goalIds.length > 0 && goalIds.every((id: string) =>
      (allCheckIns || []).some((c: any) => c.goal_id === id && c.quarter === 'Q1'));
    return { ...e, goals: goals.length, totalWeightage, phase, q1Done };
  });

  const pendingCount = employeeStats.filter((e: any) => e.phase === 'Pending approval').length;
  const trackingCount = employeeStats.filter((e: any) => e.phase === 'Tracking').length;

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden border-border/70 bg-gradient-to-br from-[oklch(0.22_0.06_275)] via-[oklch(0.28_0.1_275)] to-[oklch(0.35_0.16_290)] text-white">
        <CardContent className="relative p-8">
          <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] uppercase tracking-[0.14em] backdrop-blur">
                <ShieldCheck className="h-3 w-3" />Administrator
              </div>
              <h1 className="mt-4 text-3xl font-semibold tracking-tight md:text-4xl">Organization Overview</h1>
              <p className="mt-2 max-w-xl text-[14px] text-white/70">
                Monitor cycle progress, completion rates, and exception handling across the entire organization.
              </p>
            </div>
            <Button asChild size="lg" className="bg-white text-indigo-700 hover:bg-white/90">
              <a href="/api/export"><Download className="h-4 w-4" />Export achievement CSV</a>
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard icon={Users} label="Employees" value={String(employees.length)} tone="violet" />
        <StatCard icon={Target} label="Total Goals" value={String((allGoals || []).length)} tone="blue" />
        <StatCard icon={AlertCircle} label="Pending Approval" value={String(pendingCount)} tone="amber" />
        <StatCard icon={CheckCircle2} label="Goal-set Done" value={`${trackingCount} / ${employees.length}`} tone="emerald" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/70 lg:col-span-2">
          <CardHeader className="border-b border-border/60 py-4">
            <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
              <BarChart3 className="h-4 w-4 text-violet-600" />Completion dashboard
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-6">Employee</TableHead>
                  <TableHead>Goals</TableHead>
                  <TableHead>Weight</TableHead>
                  <TableHead>Phase</TableHead>
                  <TableHead>Q1</TableHead>
                  <TableHead className="pr-6 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employeeStats.map((e: any) => (
                  <TableRow key={e.id}>
                    <TableCell className="pl-6">
                      <div className="leading-tight">
                        <div className="text-[13.5px] font-medium">{e.full_name}</div>
                        <div className="text-[12px] text-muted-foreground">{e.email}</div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-[13px]">{e.goals}</TableCell>
                    <TableCell className="font-mono text-[13px]">{e.totalWeightage}%</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={PHASE_STYLES[e.phase] || ''}>{e.phase}</Badge>
                    </TableCell>
                    <TableCell>
                      {e.q1Done ? (
                        <span className="inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />Complete
                        </span>
                      ) : <span className="text-[12px] text-muted-foreground">Pending</span>}
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      {e.phase === 'Tracking' && (
                        <form action={unlockGoals}>
                          <input type="hidden" name="employee_id" value={e.id} />
                          <Button type="submit" size="sm" variant="ghost" className="h-7 text-amber-700 hover:bg-amber-50">
                            <Unlock className="h-3.5 w-3.5" />Unlock
                          </Button>
                        </form>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="border-border/70">
          <CardHeader className="border-b border-border/60 py-4">
            <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
              <Activity className="h-4 w-4 text-indigo-600" />Recent audit trail
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y divide-border/60">
              {(auditLog || []).length === 0 ? (
                <li className="text-center text-muted-foreground text-sm py-8">No audit entries yet.</li>
              ) : (auditLog || []).map((a: any) => (
                <li key={a.id} className="flex gap-3 px-5 py-3.5">
                  <div className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" />
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="text-[13px]">
                      <span className="font-medium">{a.profiles?.full_name || 'System'}</span>{' '}
                      <span className="text-muted-foreground">{String(a.action).replace(/_/g, ' ')}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[11.5px] text-muted-foreground">
                      <span>{a.entity_type}</span><span>\u00b7</span><span>{new Date(a.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}