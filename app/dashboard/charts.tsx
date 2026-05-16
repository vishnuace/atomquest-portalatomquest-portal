'use client';

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Line, PieChart, Pie, Cell, ComposedChart } from 'recharts';

const COLORS = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#3b82f6'];

export function ProgressionChart({ data }: { data: any[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <ComposedChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="youGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4}/>
            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.012 258)" vertical={false} />
        <XAxis dataKey="quarter" tick={{ fontSize: 11, fill: 'oklch(0.52 0.03 260)' }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: 'oklch(0.52 0.03 260)' }} domain={[0, 100]} axisLine={false} tickLine={false} />
        <Tooltip
          contentStyle={{ background: 'white', border: '1px solid oklch(0.92 0.012 258)', borderRadius: 8, fontSize: 12 }}
          formatter={(v: any) => v === null ? '\u2014' : `${v}%`}
        />
        <Area type="monotone" dataKey="you" stroke="#8b5cf6" strokeWidth={2.5} fill="url(#youGradient)" name="You" />
        <Line type="monotone" dataKey="team" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth={2} dot={false} name="Team avg" />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function WeightageChart({ data }: { data: { name: string; value: number }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie data={data} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={2} dataKey="value" stroke="white" strokeWidth={2}>
            {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
          </Pie>
          <Tooltip
            contentStyle={{ background: 'white', border: '1px solid oklch(0.92 0.012 258)', borderRadius: 8, fontSize: 12 }}
            formatter={(v: any) => `${v}%`}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Total</div>
        <div className="text-xl font-semibold tabular-nums">{total}%</div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 text-[12px]">
        {data.map((d, i) => (
          <div key={d.name} className="flex items-center gap-2">
            <div className="h-2.5 w-2.5 rounded-sm" style={{ background: COLORS[i % COLORS.length] }} />
            <span className="flex-1 truncate text-muted-foreground">{d.name}</span>
            <span className="font-mono font-medium">{d.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}