import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Users, AlertCircle, CheckCircle2, BarChart3, Briefcase, ChevronRight } from 'lucide-react';
import { HeroStat, StatCard, PHASE_STYLES, initials } from './ui-bits';

export async function ManagerView({ profile }: { profile: any }) {
  const supabase = await createClient();
  const { data: cycle } = await supabase.from('cycles').select('*').eq('is_active', true).single();

  const { data: reports } = await supabase.from('profiles').select('*').eq('manager_id', profile.id).order('full_name');

  const reportStats = await Promise.all((reports || []).map(async (r: any) => {
    const { data: goals } = await supabase.from('goals').select('id, status, weightage').eq('employee_id', r.id).eq('cycle_id', cycle?.id);
    const allGoals = goals || [];
    const submitted = allGoals.filter((g: any) => g.status === 'submitted').length;
    const approved = allGoals.filter((g: any) => g.status === 'approved').length;
    const total_weightage = allGoals.reduce((s: number, g: any) => s + Number(g.weightage), 0);
    let phase = 'No goals'; let needs_action = false; let can_checkin = false;
    if (allGoals.length === 0) phase = 'No goals';
    else if (approved === allGoals.length) { phase = 'Tracking'; can_checkin = true; }
    else if (submitted > 0) { phase = 'Awaiting Review'; needs_action = true; }
    else phase = 'In progress';
    return { ...r, phase, needs_action, can_checkin, total_weightage, count: allGoals.length };
  }));

  const pendingCount = reportStats.filter((r: any) => r.needs_action).length;
  const approvedCount = reportStats.filter((r: any) => r.can_checkin).length;

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden border-border/70 bg-gradient-to-br from-[oklch(0.22_0.06_275)] via-[oklch(0.28_0.1_275)] to-[oklch(0.35_0.16_290)] text-white">
        <CardContent className="relative p-8">
          <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] uppercase tracking-[0.14em] backdrop-blur">
                <Briefcase className="h-3 w-3" />Manager Dashboard
              </div>
              <h1 className="mt-4 text-3xl font-semibold tracking-tight md:text-4xl">Team Overview</h1>
              <p className="mt-2 max-w-lg text-[14px] text-white/70">
                {pendingCount > 0 ? `${pendingCount} submission${pendingCount === 1 ? '' : 's'} awaiting your review. Keep your team aligned and unblocked.` : 'All caught up. Track your team\u2019s quarterly progress.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <HeroStat label="Direct reports" value={String(reportStats.length)} />
              <HeroStat label="Awaiting review" value={String(pendingCount)} />
              <HeroStat label="In tracking" value={String(approvedCount)} />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard icon={Users} label="Direct Reports" value={String(reportStats.length)} tone="violet" />
        <StatCard icon={AlertCircle} label="Awaiting Review" value={String(pendingCount)} tone="amber" />
        <StatCard icon={CheckCircle2} label="Approved & Tracking" value={String(approvedCount)} tone="emerald" />
      </div>

      <Card className="border-border/70">
        <CardHeader className="border-b border-border/60 py-4">
          <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
            <Users className="h-4 w-4 text-violet-600" />My team
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {reportStats.length === 0 ? (
            <p className="text-muted-foreground text-center py-12">No direct reports.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-6">Employee</TableHead>
                  <TableHead>Goals</TableHead>
                  <TableHead>Weightage</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-6 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reportStats.map((r: any) => (
                  <TableRow key={r.id}>
                    <TableCell className="pl-6">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="bg-gradient-to-br from-violet-500 to-indigo-600 text-[11px] font-medium text-white">
                            {initials(r.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="leading-tight">
                          <div className="text-[13.5px] font-medium">{r.full_name}</div>
                          <div className="text-[12px] text-muted-foreground">{r.email}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-[13px]">{r.count}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={Math.min(r.total_weightage, 100)} className="h-1.5 w-20" />
                        <span className="font-mono text-[12px] text-muted-foreground">{r.total_weightage}%</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={PHASE_STYLES[r.phase] || ''}>
                        {r.needs_action && <AlertCircle className="mr-1 h-3 w-3" />}
                        {r.can_checkin && <CheckCircle2 className="mr-1 h-3 w-3" />}
                        {r.phase}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <div className="flex justify-end gap-1">
                        <Button asChild size="sm" variant="ghost" className="h-7 text-violet-700 hover:bg-violet-50">
                          <Link href={`/dashboard/review/${r.id}`}>
                            {r.needs_action ? 'Review' : 'View'}<ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                        {r.can_checkin && (
                          <Button asChild size="sm" variant="ghost" className="h-7 text-indigo-700 hover:bg-indigo-50">
                            <Link href={`/dashboard/checkin-view/${r.id}`}>Check-ins</Link>
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}