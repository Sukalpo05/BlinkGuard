import { useId } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from './ui';

const tip = { contentStyle: { background: '#15151f', border: '1px solid rgba(255,255,255,.1)', borderRadius: 12, color: '#fff' }, cursor: { stroke: 'rgba(255,255,255,.1)', fill: 'rgba(255,255,255,.04)' } };
const tick = { fill: '#8b8ba3', fontSize: 12 };

export function ChartCard({ title, data, dataKey, kind, unit = '', color = '#a5b4fc' }: { title: string; data: object[]; dataKey: string; kind: 'area' | 'bar' | 'line'; unit?: string; color?: string }) {
  const id = useId().replace(/:/g, ''); const common = { data, margin: { top: 8, right: 8, left: -16, bottom: 0 } };
  const axes = <><CartesianGrid stroke="rgba(255,255,255,.06)" vertical={false} /><XAxis dataKey="label" tick={tick} tickLine={false} axisLine={false} /><YAxis tick={tick} tickLine={false} axisLine={false} /><Tooltip {...tip} formatter={(v: number) => `${v}${unit}`} /></>;
  return (
    <Card>
      <h3 className="mb-4 text-sm font-semibold text-zinc-300">{title}</h3>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          {kind === 'area' ? (
            <AreaChart {...common}><defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity={0.45} /><stop offset="1" stopColor={color} stopOpacity={0} /></linearGradient></defs>{axes}<Area dataKey={dataKey} stroke={color} strokeWidth={2.5} fill={`url(#${id})`} type="monotone" /></AreaChart>
          ) : kind === 'bar' ? (
            <BarChart {...common}>{axes}<Bar dataKey={dataKey} fill={color} radius={[8, 8, 0, 0]} /></BarChart>
          ) : (
            <LineChart {...common}>{axes}<Line dataKey={dataKey} stroke={color} strokeWidth={2.5} dot={{ r: 3, fill: color }} type="monotone" /></LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
