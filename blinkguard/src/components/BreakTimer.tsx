import { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { Button, Card, ProgressRing } from './ui';

export function BreakTimer({ onDone }: { onDone?: () => void }) {
  const [left, setLeft] = useState(20), [run, setRun] = useState(false), [done, setDone] = useState(false);
  useEffect(() => { if (!run) return; const id = setInterval(() => setLeft(l => l - 1), 1000); return () => clearInterval(id); }, [run]);
  useEffect(() => { if (left <= 0) { setRun(false); setDone(true); setLeft(20); onDone?.(); } }, [left]); // eslint-disable-line
  return (
    <Card className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
      <ProgressRing value={((20 - left) / 20) * 100} size={120} stroke={9}><div className="text-3xl font-bold tabular-nums">{left}<span className="text-sm text-zinc-400">s</span></div></ProgressRing>
      <div className="flex-1">
        <h3 className="font-semibold">20-20-20 break</h3>
        <p className="mb-3 text-sm text-zinc-400">{done ? 'Nice. Your eyes had a rest.' : 'Look at something 20 feet (6 m) away for 20 seconds.'}</p>
        <Button onClick={() => { setDone(false); setRun(r => !r); }}>{run ? <><Pause size={16} />Pause</> : <><Play size={16} />{left < 20 ? 'Resume' : 'Start'}</>}</Button>
      </div>
    </Card>
  );
}
