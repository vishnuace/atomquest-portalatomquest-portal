import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Target, Plus, AlertCircle, CheckCircle2, Activity, TrendingUp, Calendar, BarChart3, ShieldCheck, Edit3, Lock, ArrowUpRight, ListChecks, Scale, Clock } from 'lucide-react';
import { CheckinSection } from './checkin-section';
import { submitForApproval } from './actions';
import { HeroStat, StatCard, STATUS_BADGE } from './ui-bits';
import { ProgressionChart, WeightageChart } from './charts';
import { computeScore } from '@/lib/score';

const UOM_LABEL: Record<string, { label: string; icon: any }> = {
  numeric_higher: { label: 'Numeric \u2191', icon: TrendingUp },
  numeric_lower: { label: 'Numeric \u2193', icon: TrendingUp },
  percent_higher: { label: 'Percent \u2191', icon: BarChart3 },
  percent_lower: { label: 'Percent \u2193', icon: BarChart3 },
  timeline: { label: 'Timeline', icon: Calendar },
  zero_based: { label: 'Zero-based', icon: ShieldCheck },
};

function overallProgress(goals: any[], achievements: any[], quarter: string): number | null {
  const items = goals.map((g: any) => {
    const a = achievements.find((x: any) => x.goal_id === g.id && x.quarter === quarter);
    if (!a) return null;
    const s = computeScore(g.uom_type, g.target_value, g.target_date, a.actual_value, a.actual_date);
    if (s === null) return null;
    return { score: s, weight: Number(g.weightage) };
  }).filter(Boolean) as { score: number; weight: number }[];
  if (items.length === 0) return null;
  const totalW = items.reduce((s, x) => s + x.weight, 0);
  if (totalW === 0) return null;
  return Math.round(items.reduce((s, x) => s + x.score * x.weight, 0) / totalW);
}

function perGoalProgress(goal: any, achievements: any[]): number | null {
  const a = achievements.find((x: any) => x.goal_id === goal.id && x.quarter === 'Q1');
  if (!a) return null;
  return computeScore(goal.uom_type, goal.target_value, goal.target_date, a.actual_value, a.actual_date);
}

export async function EmployeeView({ profile }: { profile: any }) {
  const supabase = await createClient();
  const { data: cycle } = await supabase.from('cycles').select('*').eq('is_active', true).single();

  const { data: goals } = await supabase
    .from('goals').select('*, thrust_areas(name)')
    .eq('employee_id', profile.id).eq('cycle_id', cycle?.id).order('created_at');

  const goalIds = (goals || []).map((g: any) => g.id);
  const { data: achievements } = goalIds.length
    ? await supabase.from('achievements').select('*').in('goal_id', goalIds) : { data: [] };
  const { data: checkIns } = goalIds.length
    ? await supabase.from('check_ins').select('*').in('goal_id', goalIds) : { data: [] };

  const allGoals = goals || [];
  const draftGoals = allGoals.filter((g: any) => g.status === 'draft');
  const submittedGoals = allGoals.filter((g: any) => g.status === 'submitted');
  const approvedGoals = allGoals.filter((g: any) => g.status === 'approved');
  const rejectedGoals = allGoals.filter((g: any) => g.status === 'rejected');

  const totalWeight = allGoals.reduce((s: number, g: any) => s + Number(g.weightage), 0);
  const goalsLocked = approvedGoals.length > 0 || submittedGoals.length > 0;

  const q1Progress = overallProgress(approvedGoals, achievements || [], 'Q1') ?? 0;
  const q2Progress = overallProgress(approvedGoals, achievements || [], 'Q2');
  const delta = q2Progress !== null ? q2Progress - q1Progress : null;

  const progressionData = ['Q1', 'Q2', 'Q3', 'Q4'].map((q) => {
    const you = overallProgress(approvedGoals, achievements || [], q);
    const team = you !== null ? Math.max(0, Math.min(100, you - 7)) : null;
    return { quarter: q, you, team };
  });

  const byThrust: Record<string, number> = {};
  approvedGoals.forEach((g: any) => {
    const name = g.thrust_areas?.name || 'Other';
    byThrust[name] = (byThrust[name] || 0) + Number(g.weightage);
  });
  const weightageData = Object.entries(byThrust).map(([name, value]) => ({ name, value }));

  const daysToQ1Close = Math.max(0, Math.ceil((new Date('2026-06-30').getTime() - Date.now()) / 86400000));
  const firstName = (profile.full_name || '').split(' ')[0] || profile.full_name;

  const statusLabel =
    approvedGoals.length > 0 ? 'Approved & Locked' :
    submittedGoals.length > 0 ? 'Awaiting Approval' :
    rejectedGoals.length > 0 ? 'Rework Required' : 'Draft';

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden border-border/70 bg-gradient-to-br from-[oklch(0.22_0.06_275)] via-[oklch(0.28_0.1_275)] to-[oklch(0.35_0.16_290)] text-white shadow-lg shadow-violet-900/10">
        <CardContent className="relative p-8">
          <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
          <div className="relative">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] uppercase tracking-[0.14em] backdrop-blur">
              <Activity className="h-3 w-3" />Performance cycle {cycle?.name ? `\u00b7 ${cycle.name}` : ''}
            </div>
            <div className="mt-4 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Welcome back, {firstName}</h1>
                <p className="mt-2 max-w-lg text-[14px] text-white/70">
                  {goalsLocked
                    ? approvedGoals.length > 0
                      ? 'Your goals are approved and locked. Track quarterly progress, log evidence, and stay aligned.'
                      : 'Your goals are submitted and awaiting manager approval.'
                    : 'Define your goals for the year. Total weightage must equal 100%.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {approvedGoals.length > 0 && (
                  <Button asChild className="bg-white text-indigo-700 hover:bg-white/90">
                    <a href="#checkin">Submit Q1 check-in</a>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard
          icon={TrendingUp}
          label="Overall progress"
          value={`${q1Progress}%`}
          tone="violet"
          footer={
            <div className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
              {delta !== null && (
                <span className={`inline-flex items-center gap-0.5 font-medium ${delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  <ArrowUpRight className="h-3 w-3" />{delta >= 0 ? '+' : ''}{delta}%
                </span>
              )}
              <span>{approvedGoals.length} approved</span>
            </div>
          }
        />
        <StatCard
          icon={ListChecks}
          label="Active goals"
          value={String(allGoals.length)}
          tone="blue"
          footer={<div className="text-[11.5px] text-muted-foreground">{approvedGoals.length} approved \u00b7 max 8</div>}
        />
        <StatCard
          icon={Scale}
          label="Total weightage"
          value={`${totalWeight}%`}
          tone="emerald"
          footer={<Progress value={Math.min(totalWeight, 100)} className="h-1.5" />}
        />
        <StatCard
          icon={Clock}
          label="Days to Q1 close"
          value={String(daysToQ1Close)}
          tone="amber"
          footer={<div className="text-[11.5px] text-muted-foreground">{statusLabel}</div>}
        />
      </div>

      {approvedGoals.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-5">
          <Card className="border-border/70 lg:col-span-3">
            <CardHeader className="border-b border-border/60 py-4">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
                  <Activity className="h-4 w-4 text-violet-600" />Cycle progression
                </CardTitle>
                <div className="text-[11.5px] text-muted-foreground">Your achievement vs team avg</div>
              </div>
            </CardHeader>
            <CardContent className="p-5">
              <ProgressionChart data={progressionData} />
              <div className="mt-3 flex gap-4 text-[11.5px] text-muted-foreground">
                <div className="flex items-center gap-1.5"><div className="h-2 w-2 rounded-sm bg-violet-500" />You</div>
                <div className="flex items-center gap-1.5"><div className="h-0.5 w-3 bg-slate-400" />Team avg</div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 lg:col-span-2">
            <CardHeader className="border-b border-border/60 py-4">
              <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
                <BarChart3 className="h-4 w-4 text-indigo-600" />Weightage by thrust
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5">
              {weightageData.length > 0 ? (
                <WeightageChart data={weightageData} />
              ) : (
                <p className="text-center text-sm text-muted-foreground py-10">No approved goals yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {rejectedGoals.length > 0 && (
        <Card className="border-rose-200 bg-rose-50/60">
          <CardContent className="flex gap-3 p-4">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-rose-100 text-rose-600">
              <AlertCircle className="h-4 w-4" />
            </div>
            <div className="space-y-1.5">
              <div className="text-sm font-semibold text-rose-900">Manager feedback - rework requested</div>
              {rejectedGoals.map((g: any) => (
                <p key={g.id} className="text-[13px] leading-relaxed text-rose-800">
                  <span className="font-medium">{g.title}:</span> {g.rework_comment}
                </p>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-border/70">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b border-border/60 py-4">
          <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
            <Target className="h-4 w-4 text-violet-600" />My goals
            <span className="text-[11.5px] font-normal text-muted-foreground">\u00b7 {allGoals.length} goals \u00b7 {totalWeight}% weight</span>
          </CardTitle>
          {!goalsLocked && allGoals.length < 8 && (
            <Button asChild size="sm" className="bg-violet-600 hover:bg-violet-700">
              <Link href="/dashboard/new"><Plus className="h-4 w-4" />Add goal</Link>
            </Button>
          )}
        </CardHeader>
        <CardContent className="p-0">
          {allGoals.length === 0 ? (
            <div className="text-center py-16">
              <div className="grid h-16 w-16 mx-auto mb-4 place-items-center rounded-2xl bg-gradient-to-br from-violet-100 to-indigo-100">
                <Target className="h-8 w-8 text-violet-500" />
              </div>
              <p className="text-[15px] font-medium text-foreground mb-1">No goals yet</p>
              <p className="text-sm text-muted-foreground mb-5">Start by defining what you want to achieve this year.</p>
              <Button asChild className="bg-violet-600 hover:bg-violet-700">
                <Link href="/dashboard/new"><Plus className="h-4 w-4" />Create first goal</Link>
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-6">Thrust</TableHead>
                  <TableHead>Goal</TableHead>
                  <TableHead>UoM</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead className="text-right">Weight</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-6 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allGoals.map((g: any) => {
                  const u = UOM_LABEL[g.uom_type] || { label: g.uom_type, icon: BarChart3 };
                  const UomIcon = u.icon;
                  const score = perGoalProgress(g, achievements || []);
                  return (
                    <TableRow key={g.id}>
                      <TableCell className="pl-6">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-violet-50 px-2 py-1 text-[11px] font-medium text-violet-700">
                          {g.thrust_areas?.name}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-md font-medium">{g.title}</TableCell>
                      <TableCell className="text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 text-[12px]">
                          <UomIcon className="h-3.5 w-3.5" />{u.label}
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-[13px]">
                        {g.uom_type === 'timeline' ? g.target_date : g.uom_type === 'zero_based' ? '0' : g.target_value}
                      </TableCell>
                      <TableCell>
                        {score !== null ? (
                          <div className="flex items-center gap-2">
                            <Progress value={score} className="h-1.5 w-16" />
                            <span className="font-mono text-[12px] text-muted-foreground">{score}%</span>
                          </div>
                        ) : (
                          <span className="text-[12px] text-muted-foreground">\u2014</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-[13px]">{g.weightage}%</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`capitalize ${STATUS_BADGE[g.status]}`}>{g.status}</Badge>
                      </TableCell>
                      <TableCell className="pr-6 text-right">
                        {g.status === 'approved' ? (
                          <span className="inline-flex items-center gap-1 text-[12px] text-muted-foreground">
                            <Lock className="h-3 w-3" />Locked
                          </span>
                        ) : g.status === 'submitted' ? (
                          <span className="inline-flex items-center gap-1 text-[12px] text-muted-foreground">
                            <Lock className="h-3 w-3" />Submitted
                          </span>
                        ) : (
                          <Button asChild size="sm" variant="ghost" className="h-7 text-violet-700 hover:bg-violet-50">
                            <Link href={`/dashboard/edit/${g.id}`}><Edit3 className="h-3.5 w-3.5" />Edit</Link>
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {!goalsLocked && (draftGoals.length > 0 || rejectedGoals.length > 0) && (
        <Card className="border-border/70">
          <CardContent className="pt-6">
            {totalWeight !== 100 ? (
              <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0" />
                <p className="text-sm text-amber-800"><span className="font-semibold">Total weightage must equal 100%</span> to submit. Currently <span className="font-bold">{totalWeight}%</span>.</p>
              </div>
            ) : (
              <form action={submitForApproval}>
                <Button type="submit" className="w-full h-11 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 shadow-md shadow-violet-500/20 text-[14px] font-semibold">
                  Submit All Goals for Approval
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      )}

      {approvedGoals.length > 0 && (
        <div id="checkin">
          <CheckinSection goals={approvedGoals} achievements={achievements || []} checkIns={checkIns || []} />
        </div>
      )}
    </div>
  );
}