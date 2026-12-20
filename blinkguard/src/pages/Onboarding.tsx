import { useState } from 'react';
import { Eye, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { Button, Card, Toggle, cx } from '../components/ui';

const STEPS = [
  { icon: ShieldCheck, title: 'Protect your eyes while you work.', body: 'Gentle reminders help you blink and rest before strain builds up.' },
  { icon: Eye, title: 'BlinkGuard monitors your screen habits and blink activity.', body: 'See screen time, blink rate and break patterns in one calm dashboard.' },
  { icon: SlidersHorizontal, title: 'Set your preferences and start monitoring.', body: 'You can change everything later in Settings.' },
];
export function Onboarding({ onDone }: { onDone: (cam: boolean) => void }) {
  const [i, setI] = useState(0), [rule, setRule] = useState(true), [cam, setCam] = useState(true), st = STEPS[i], last = i === 2;
  const prefs: [string, boolean, (v: boolean) => void][] = [['20-20-20 break reminders', rule, setRule], ['Start camera monitoring now', cam, setCam]];
  return (
    <div className="grid min-h-screen place-items-center p-4">
      <Card className="w-full max-w-lg p-8 text-center">
        <div className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-2xl bg-indigo-300 text-[#0b0b10]"><st.icon size={30} /></div>
        <h1 className="text-2xl font-extrabold tracking-tight">{st.title}</h1><p className="mx-auto mt-2 max-w-sm text-zinc-400">{st.body}</p>
        {last && <div className="mt-6 space-y-3 text-left">{prefs.map(([l, v, f]) => <div key={l} className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-3 text-sm"><span>{l}</span><Toggle label={l} checked={v} onChange={f} /></div>)}</div>}
        <div className="my-6 flex justify-center gap-2">{STEPS.map((_, n) => <span key={n} className={cx('h-1.5 rounded-full transition-all', n === i ? 'w-6 bg-indigo-300' : 'w-1.5 bg-white/20')} />)}</div>
        <div className="flex justify-between">{i > 0 ? <Button variant="ghost" onClick={() => setI(i - 1)}>Back</Button> : <span />}<Button onClick={() => (last ? onDone(cam) : setI(i + 1))}>{last ? 'Get Started' : 'Next'}</Button></div>
      </Card>
    </div>
  );
}
