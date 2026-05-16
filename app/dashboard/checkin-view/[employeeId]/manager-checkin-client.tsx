'use client';

import { useState, useActionState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import Link from 'next/link';
import { upsertCheckInComment } from '../../checkin-actions';
import { computeScore } from '@/lib/score';
import { BarChart3, ChevronLeft } from 'lucide-react';

const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'] as const;

export function ManagerCheckinClient({ employee, goals, achievements, checkIns }: any) {
  const [quarter, setQuarter] = useState<typeof QUARTERS[number]>('Q1');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Check-ins: {employee.full_name}</h2>
        <Link href="/dashboard">
          <Button variant="outline" size="sm"><ChevronLeft className="w-4 h-4 mr-1" />Back</Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-600" />Quarterly Review
            </CardTitle>
            <div className="flex gap-1 bg-slate-100 p-1 rounded">
              {QUARTERS.map((q) => (
                <button key={q} onClick={() => setQuarter(q)}
                  className={`px-3 py-1 text-sm font-medium rounded transition ${
                    quarter === q ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-600 hover:text-slate-900'
                  }`}>{q}</button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {goals.length === 0 ? (
            <p className="text-slate-500 text-center py-8">No approved goals yet.</p>
          ) : (
            <div className="space-y-3">
              {goals.map((g: any) => {
                const ach = achievements.find((a: any) => a.goal_id === g.id && a.quarter === quarter);
                const cmt = checkIns.find((c: any) => c.goal_id === g.id && c.quarter === quarter);
                return <ManagerCheckinRow key={`${g.id}-${quarter}`} goal={g} achievement={ach} comment={cmt} quarter={quarter} />;
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ManagerCheckinRow({ goal, achievement, comment, quarter }: any) {
  const [state, formAction, isPending] = useActionState(upsertCheckInComment, { error: null as string | null, success: false });

  const score = achievement ? computeScore(
    goal.uom_type, goal.target_value, goal.target_date,
    achievement.actual_value, achievement.actual_date
  ) : null;

  const displayActual = achievement?.actual_value ?? achievement?.actual_date ?? null;

  return (
    <div className="border rounded-lg p-4">
      <div className="flex justify-between items-start mb-3">
        <div>
          <p className="text-xs text-slate-500">{goal.thrust_areas?.name}</p>
          <p className="font-medium">{goal.title}</p>
          <p className="text-xs text-slate-500 mt-1">
            Target: {goal.uom_type === 'timeline' ? goal.target_date : goal.uom_type === 'zero_based' ? '0' : goal.target_value}
            {' \u00b7 '}Weight: {goal.weightage}%
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500">Achievement</p>
          <p className="font-medium">
            {displayActual !== null ? displayActual : <span className="text-slate-400">Not entered</span>}
          </p>
          {score !== null && (
            <p className={`text-sm font-bold mt-1 ${score === 100 ? 'text-emerald-600' : score >= 70 ? 'text-blue-600' : 'text-amber-600'}`}>
              Score: {score}%
            </p>
          )}
          {achievement?.status && (
            <p className="text-xs text-slate-500 mt-1 capitalize">{String(achievement.status).replace('_', ' ')}</p>
          )}
        </div>
      </div>

      <form action={formAction} className="space-y-2 mt-3 pt-3 border-t">
        <input type="hidden" name="goal_id" value={goal.id} />
        <input type="hidden" name="quarter" value={quarter} />
        <Label className="text-xs">Check-in Comment</Label>
        <Textarea name="comment" defaultValue={comment?.comment || ''} placeholder="Document your discussion..." rows={2} />
        <div className="flex items-center gap-3">
          <Button type="submit" size="sm" variant="outline" disabled={isPending}>
            {isPending ? 'Saving...' : 'Save Comment'}
          </Button>
          {state?.success && <p className="text-xs text-emerald-600">Saved</p>}
          {state?.error && <p className="text-xs text-red-600">{state.error}</p>}
        </div>
      </form>
    </div>
  );
}