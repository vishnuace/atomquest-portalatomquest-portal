'use client';

import { useState, useActionState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { updateGoalAsManager, approveGoals, rejectGoals } from '../../manager-actions';

export function ReviewClient({ employee, goals, cycle }: any) {
  const [showRework, setShowRework] = useState(false);

  const total = goals.reduce((s: number, g: any) => s + Number(g.weightage), 0);
  const submittedGoals = goals.filter((g: any) => g.status === 'submitted');
  const canAct = submittedGoals.length > 0 && submittedGoals.length === goals.length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Review: {employee.full_name}</h2>
        <Link href="/dashboard"><Button variant="outline" size="sm">Back to Team</Button></Link>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-slate-500">Cycle</p>
              <p className="font-semibold">{cycle?.name}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Weightage</p>
              <p className={`font-semibold ${total === 100 ? 'text-green-600' : 'text-amber-600'}`}>{total}%</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Goals</p>
              <p className="font-semibold">{goals.length}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {goals.length === 0 ? (
        <Card><CardContent className="pt-6 text-center text-slate-500">No goals submitted yet.</CardContent></Card>
      ) : (
        goals.map((g: any) => <GoalReviewRow key={g.id} goal={g} />)
      )}

      {canAct && (
        <Card>
          <CardContent className="pt-6 space-y-4">
            {!showRework ? (
              <div className="flex gap-3">
                <form action={approveGoals} className="flex-1">
                  <input type="hidden" name="employee_id" value={employee.id} />
                  <Button type="submit" className="w-full" disabled={total !== 100}>
                    {total !== 100 ? `Cannot approve - total must be 100% (currently ${total}%)` : 'Approve All Goals'}
                  </Button>
                </form>
                <Button variant="outline" onClick={() => setShowRework(true)}>Return for Rework</Button>
              </div>
            ) : (
              <form action={rejectGoals} className="space-y-3">
                <input type="hidden" name="employee_id" value={employee.id} />
                <Label htmlFor="comment">Rework Comment *</Label>
                <Textarea id="comment" name="comment" required placeholder="Explain what needs to change..." />
                <div className="flex gap-2">
                  <Button type="submit" variant="destructive">Send Back</Button>
                  <Button type="button" variant="outline" onClick={() => setShowRework(false)}>Cancel</Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function GoalReviewRow({ goal }: { goal: any }) {
  const [state, formAction, isPending] = useActionState(updateGoalAsManager, { error: null, success: false });
  const editable = goal.status === 'submitted';

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex justify-between items-start mb-3">
          <div>
            <p className="text-sm text-slate-500">{goal.thrust_areas?.name}</p>
            <Badge variant="outline" className="mt-1">{goal.status}</Badge>
          </div>
        </div>
        <form action={formAction} className="space-y-3">
          <input type="hidden" name="goal_id" value={goal.id} />

          <div className="space-y-2">
            <Label>Title</Label>
            <Input name="title" defaultValue={goal.title} disabled={!editable} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {goal.uom_type === 'timeline' ? (
              <div className="space-y-2">
                <Label>Target Date</Label>
                <Input name="target_date" type="date" defaultValue={goal.target_date || ''} disabled={!editable} />
              </div>
            ) : goal.uom_type !== 'zero_based' ? (
              <div className="space-y-2">
                <Label>Target Value</Label>
                <Input name="target_value" type="number" step="0.01" defaultValue={goal.target_value || ''} disabled={!editable} />
              </div>
            ) : (
              <div className="space-y-2">
                <Label>Target</Label>
                <Input value="0 (zero-based)" disabled />
              </div>
            )}
            <div className="space-y-2">
              <Label>Weightage</Label>
              <Input name="weightage" type="number" min="10" max="100" defaultValue={goal.weightage} disabled={!editable} />
            </div>
          </div>

          {goal.description && (
            <div className="space-y-2">
              <Label>Description</Label>
              <p className="text-sm text-slate-600 p-2 bg-slate-50 rounded">{goal.description}</p>
            </div>
          )}

          {editable && (
            <div className="flex items-center gap-3">
              <Button type="submit" variant="outline" size="sm" disabled={isPending}>
                {isPending ? 'Saving...' : 'Save Edits'}
              </Button>
              {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
              {state?.success && <p className="text-sm text-green-600">Saved</p>}
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}