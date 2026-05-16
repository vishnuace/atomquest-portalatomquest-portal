'use client';

import { useState, useActionState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { upsertAchievement } from './checkin-actions';
import { computeScore } from '@/lib/score';
import { BarChart3, MessageSquare } from 'lucide-react';

const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'] as const;

export function CheckinSection({ goals, achievements, checkIns }: any) {
  const [quarter, setQuarter] = useState<typeof QUARTERS[number]>('Q1');

  return (
    <Card className="border-border/70">
      <CardHeader className="border-b border-border/60 py-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
            <BarChart3 className="h-4 w-4 text-indigo-600" />Quarterly check-in
          </CardTitle>
          <div className="flex rounded-lg bg-muted p-1 text-[12px] font-medium">
            {QUARTERS.map((q) => (
              <button key={q} onClick={() => setQuarter(q)}
                className={`rounded-md px-3 py-1 transition ${
                  quarter === q ? 'bg-white text-indigo-700 shadow-sm' : 'text-muted-foreground hover:text-foreground'
                }`}>{q}</button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-5">
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((g: any) => {
            const ach = achievements.find((a: any) => a.goal_id === g.id && a.quarter === quarter);
            const cmt = checkIns.find((c: any) => c.goal_id === g.id && c.quarter === quarter);
            return <CheckinCard key={`${g.id}-${quarter}`} goal={g} achievement={ach} comment={cmt?.comment} quarter={quarter} />;
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function CheckinCard({ goal, achievement, comment, quarter }: any) {
  const [state, formAction, isPending] = useActionState(upsertAchievement, { error: null as string | null, success: false });
  const [actualValue, setActualValue] = useState(achievement?.actual_value?.toString() || '');
  const [actualDate, setActualDate] = useState(achievement?.actual_date || '');

  const previewActual = goal.uom_type === 'timeline' ? null : (actualValue !== '' ? Number(actualValue) : null);
  const previewDate = goal.uom_type === 'timeline' ? (actualDate || null) : null;
  const score = computeScore(goal.uom_type, goal.target_value, goal.target_date, previewActual, previewDate);

  const tone = score === null ? 'slate' : score >= 90 ? 'emerald' : score >= 70 ? 'indigo' : 'amber';
  const ringMap: Record<string, string> = {
    emerald: 'from-emerald-500 to-teal-600',
    indigo: 'from-indigo-500 to-violet-600',
    amber: 'from-amber-500 to-orange-600',
    slate: 'from-slate-300 to-slate-400',
  };
  const textMap: Record<string, string> = {
    emerald: 'text-emerald-600',
    indigo: 'text-indigo-600',
    amber: 'text-amber-600',
    slate: 'text-slate-400',
  };

  return (
    <div className="group rounded-xl border border-border/70 bg-white p-4 transition hover:border-violet-300 hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {goal.thrust_areas?.name}
          </div>
          <div className="mt-1 line-clamp-2 text-[14px] font-medium leading-snug">{goal.title}</div>
          <div className="mt-2 text-[12px] text-muted-foreground">
            Target <span className="font-mono text-foreground">
              {goal.uom_type === 'timeline' ? goal.target_date : goal.uom_type === 'zero_based' ? '0' : goal.target_value}
            </span> {' \u00b7 '}{goal.weightage}% weight
          </div>
        </div>
        <div className={`relative grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br ${ringMap[tone]}`}>
          <div className="grid h-[52px] w-[52px] place-items-center rounded-full bg-white">
            <div className={`text-[15px] font-semibold tabular-nums ${textMap[tone]}`}>
              {score === null ? '\u2014' : `${score}%`}
            </div>
          </div>
        </div>
      </div>

      <form action={formAction} className="mt-3 flex items-center gap-2">
        <input type="hidden" name="goal_id" value={goal.id} />
        <input type="hidden" name="quarter" value={quarter} />
        {goal.uom_type === 'timeline' ? (
          <input name="actual_date" type="date" value={actualDate} onChange={(e) => setActualDate(e.target.value)}
            className="h-8 flex-1 rounded-md border border-border bg-background px-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-violet-500/30" />
        ) : (
          <input name="actual_value" type="number" step="0.01" placeholder="Actual value" value={actualValue} onChange={(e) => setActualValue(e.target.value)}
            className="h-8 flex-1 rounded-md border border-border bg-background px-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-violet-500/30" />
        )}
        <select name="status" defaultValue={achievement?.status || 'not_started'}
          className="h-8 rounded-md border border-border bg-background px-2 text-[12px] focus:outline-none focus:ring-2 focus:ring-violet-500/30">
          <option value="not_started">Not started</option>
          <option value="on_track">On track</option>
          <option value="completed">Completed</option>
        </select>
        <Button type="submit" size="sm" disabled={isPending} className="h-8 bg-violet-600 hover:bg-violet-700">
          {isPending ? '...' : 'Save'}
        </Button>
      </form>

      {comment && (
        <div className="mt-3 flex gap-2 rounded-md bg-indigo-50/60 border border-indigo-100 p-2.5 text-[12px]">
          <MessageSquare className="h-3.5 w-3.5 text-indigo-600 flex-shrink-0 mt-0.5" />
          <p className="text-indigo-900"><span className="font-medium">Manager:</span> {comment}</p>
        </div>
      )}
      {state?.error && <p className="text-[12px] text-rose-600 mt-2">{state.error}</p>}
      {state?.success && <p className="text-[12px] text-emerald-600 mt-2">Saved</p>}
    </div>
  );
}