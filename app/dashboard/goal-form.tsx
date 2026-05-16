'use client';

import { useState } from 'react';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { upsertGoal } from './actions';

export function GoalForm({ thrustAreas, initial }: {
  thrustAreas: { id: string; name: string }[];
  initial?: any;
}) {
  const [state, formAction, isPending] = useActionState(upsertGoal, { error: null });
  const [uomType, setUomType] = useState(initial?.uom_type || 'numeric_higher');

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>{initial ? 'Edit Goal' : 'New Goal'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          {initial && <input type="hidden" name="id" value={initial.id} />}

          <div className="space-y-2">
            <Label htmlFor="thrust_area_id">Thrust Area *</Label>
            <select
              id="thrust_area_id" name="thrust_area_id" required
              defaultValue={initial?.thrust_area_id || ''}
              className="w-full h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm"
            >
              <option value="">Select thrust area</option>
              {thrustAreas.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">Goal Title *</Label>
            <Input id="title" name="title" required defaultValue={initial?.title || ''} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" defaultValue={initial?.description || ''} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="uom_type">Unit of Measurement *</Label>
            <select
              id="uom_type" name="uom_type" required
              value={uomType}
              onChange={(e) => setUomType(e.target.value)}
              className="w-full h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm"
            >
              <option value="numeric_higher">Numeric - Higher is better (e.g. Sales Revenue)</option>
              <option value="numeric_lower">Numeric - Lower is better (e.g. Cost, TAT)</option>
              <option value="percent_higher">Percentage - Higher is better</option>
              <option value="percent_lower">Percentage - Lower is better</option>
              <option value="timeline">Timeline - Date-based completion</option>
              <option value="zero_based">Zero-based (0 = success, e.g. Safety incidents)</option>
            </select>
          </div>

          {uomType === 'timeline' ? (
            <div className="space-y-2">
              <Label htmlFor="target_date">Target Date *</Label>
              <Input id="target_date" name="target_date" type="date" required defaultValue={initial?.target_date || ''} />
            </div>
          ) : uomType !== 'zero_based' ? (
            <div className="space-y-2">
              <Label htmlFor="target_value">Target {uomType.startsWith('percent') ? '(%)' : 'Value'} *</Label>
              <Input id="target_value" name="target_value" type="number" step="0.01" required defaultValue={initial?.target_value || ''} />
            </div>
          ) : (
            <p className="text-sm text-slate-500">Target is fixed at 0 for zero-based goals.</p>
          )}

          <div className="space-y-2">
            <Label htmlFor="weightage">Weightage (10-100) *</Label>
            <Input
              id="weightage" name="weightage" type="number"
              min="10" max="100" step="1" required
              defaultValue={initial?.weightage || ''}
            />
          </div>

          {state?.error && (
            <p className="text-sm text-red-600">{state.error}</p>
          )}

          <div className="flex gap-2">
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving...' : (initial ? 'Update Goal' : 'Create Goal')}
            </Button>
            <Button type="button" variant="outline" asChild>
              <a href="/dashboard">Cancel</a>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
