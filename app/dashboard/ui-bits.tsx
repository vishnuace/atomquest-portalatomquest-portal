import { Card, CardContent } from '@/components/ui/card';
import type { LucideIcon } from 'lucide-react';

export function initials(name: string): string {
  return (name || '').split(' ').filter(Boolean).map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?';
}

export function HeroStat({ label, value, subtle }: { label: string; value: string; subtle?: string }) {
  return (
    <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
      <div className="text-[10.5px] uppercase tracking-[0.14em] text-white/60">{label}</div>
      <div className="mt-1 text-xl font-semibold tabular-nums">{value}</div>
      {subtle && <div className="text-[10.5px] text-white/60">{subtle}</div>}
    </div>
  );
}

const TONES: Record<string, string> = {
  violet: 'from-violet-500/15 to-violet-500/0 text-violet-600',
  emerald: 'from-emerald-500/15 to-emerald-500/0 text-emerald-600',
  blue: 'from-blue-500/15 to-blue-500/0 text-blue-600',
  amber: 'from-amber-500/15 to-amber-500/0 text-amber-600',
  rose: 'from-rose-500/15 to-rose-500/0 text-rose-600',
};

export function StatCard({ icon: Icon, label, value, tone, footer }: {
  icon: LucideIcon; label: string; value: string;
  tone: 'violet' | 'emerald' | 'blue' | 'amber' | 'rose';
  footer?: React.ReactNode;
}) {
  const t = TONES[tone];
  const bg = t.split(' text-')[0];
  const text = t.split(' ').pop();
  return (
    <Card className="relative overflow-hidden border-border/70 bg-white">
      <div className={`absolute inset-x-0 top-0 h-24 bg-gradient-to-b ${bg}`} />
      <CardContent className="relative p-5">
        <div className="flex items-center justify-between">
          <div className="text-[11.5px] font-medium uppercase tracking-wider text-muted-foreground">{label}</div>
          <div className={`grid h-7 w-7 place-items-center rounded-md bg-white shadow-sm ${text}`}>
            <Icon className="h-3.5 w-3.5" />
          </div>
        </div>
        <div className="mt-2 text-[22px] font-semibold tracking-tight tabular-nums">{value}</div>
        {footer && <div className="mt-3">{footer}</div>}
      </CardContent>
    </Card>
  );
}

export const PHASE_STYLES: Record<string, string> = {
  'Tracking': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Approved': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Pending approval': 'bg-amber-50 text-amber-700 border-amber-200',
  'Awaiting Review': 'bg-amber-50 text-amber-700 border-amber-200',
  'Drafting': 'bg-slate-100 text-slate-600 border-slate-200',
  'In progress': 'bg-slate-100 text-slate-600 border-slate-200',
  'No goals': 'bg-slate-100 text-slate-500 border-slate-200',
  'Not started': 'bg-slate-100 text-slate-500 border-slate-200',
};

export const STATUS_BADGE: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  submitted: 'bg-blue-50 text-blue-700 border-blue-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};