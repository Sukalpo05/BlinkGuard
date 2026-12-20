import { useState } from 'react';
import type { Range } from '../types';
import { ANALYTICS } from '../data/mock';
import { ChartCard } from '../components/Charts';
import { Card, Segmented } from '../components/ui';

export function Analytics() {
  const [range, setRange] = useState<Range>('week'); const { data, summary } = ANALYTICS[range];
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl font-extrabold tracking-tight">Analytics</h1><p className="text-zinc-400">How your screen habits affect your eyes (sample data).</p></div>
        <Segmented value={range} onChange={setRange} options={[['today', 'Today'], ['week', 'This Week'], ['month', 'This Month']]} /></header>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{summary.map(([l, v]) => <Card key={l} className="p-4"><div className="text-2xl font-bold">{v}</div><div className="text-sm text-zinc-400">{l}</div></Card>)}</div>
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Screen time (hours)" kind="bar" data={data} dataKey="screen" unit="h" />
        <ChartCard title="Blink rate (per min)" kind="area" data={data} dataKey="blink" unit="/min" color="#7dd3fc" />
        <ChartCard title="Breaks taken" kind="bar" data={data} dataKey="breaks" color="#a5b4fc" />
        <ChartCard title="Eye-strain trend (0–100)" kind="line" data={data} dataKey="strain" color="#c7d2fe" />
      </div>
    </div>
  );
}
