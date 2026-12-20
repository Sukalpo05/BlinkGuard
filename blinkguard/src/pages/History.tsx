import { SESSIONS } from '../data/mock';
import { Card, cx } from '../components/ui';

const tone = { Comfortable: 'bg-blue-400/10 text-blue-300', Moderate: 'bg-indigo-300/15 text-indigo-300', High: 'bg-fuchsia-500/15 text-fuchsia-300' };
export function History() {
  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-extrabold tracking-tight">History</h1><p className="text-zinc-400">Sample data. Saved session history is coming next.</p></header>
      <Card className="p-2 sm:p-3">
        <div className="hidden grid-cols-5 px-4 py-2 text-xs text-zinc-500 md:grid"><span>Date</span><span>Screen time</span><span>Avg blink rate</span><span>Breaks</span><span>Eye strain</span></div>
        {SESSIONS.map(s => (
          <div key={s.id} className="grid grid-cols-2 items-center gap-2 rounded-2xl px-4 py-3 text-sm transition hover:bg-white/5 md:grid-cols-5">
            <span className="font-semibold">{s.date}</span><span className="text-right md:text-left">{s.screenTime}</span>
            <span className="text-zinc-300">{s.blinkRate} /min</span><span className="text-right text-zinc-300 md:text-left">{s.breaks} breaks</span>
            <span><span className={cx('rounded-full px-2.5 py-1 text-xs font-semibold', tone[s.strain])}>{s.strain}</span></span>
          </div>
        ))}
      </Card>
    </div>
  );
}
