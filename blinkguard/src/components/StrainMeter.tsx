import type { Strain } from '../types';
import { Card, cx } from './ui';

const POS: Record<Strain, number> = { Comfortable: 16, Moderate: 50, High: 84 };
export function StrainMeter({ level }: { level: Strain | null }) {
  return (
    <Card>
      <div className="mb-4 flex items-center justify-between"><h3 className="font-semibold">Eye strain</h3><span className="text-sm font-semibold text-indigo-300">{level ?? 'Waiting for data'}</span></div>
      <div className={cx('relative h-2 rounded-full bg-gradient-to-r from-indigo-300/30 to-indigo-300', !level && 'opacity-30')}>
        <div className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-[#0b0b10] bg-white transition-all duration-700" style={{ left: `${POS[level ?? 'Moderate']}%` }} />
      </div>
      <div className="mt-3 flex justify-between text-xs text-zinc-500"><span>Comfortable</span><span>Moderate</span><span>High</span></div>
      <p className="mt-3 text-xs text-zinc-500">Rough estimate from blink rate and session length. A wellness cue, not a medical measurement.</p>
    </Card>
  );
}
