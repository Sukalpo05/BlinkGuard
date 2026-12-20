import { useEffect, useRef, useState } from 'react';
import { CameraOff, Clock, Coffee, Eye, Ruler, Timer, TrendingUp } from 'lucide-react';
import type { Strain } from '../types';
import type { Vision } from '../services/vision';
import { BreakTimer } from '../components/BreakTimer';
import { StrainMeter } from '../components/StrainMeter';
import { Button, Card, Modal, ProgressRing, StatCard, StatusPill, hms } from '../components/ui';

const dash = (x: number | null, u = '') => (x === null ? '—' : `${x}${u}`);
const LEVELS: Strain[] = ['Comfortable', 'Moderate', 'High'];

function Preview({ stream, face }: { stream: MediaStream | null; face: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (ref.current) ref.current.srcObject = stream; }, [stream]);
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-black">
      <video ref={ref} autoPlay muted playsInline className="h-full w-full -scale-x-100 object-cover" />
      <span className="absolute left-2 top-2 rounded-md bg-black/60 px-2 py-0.5 text-[11px] font-medium">{face ? 'Face detected' : 'No face in view'}</span>
    </div>
  );
}

export function Dashboard({ v, breaks, onBreak }: { v: Vision; breaks: number; onBreak: () => void }) {
  const { snap: s, stream, enable, disable } = v;
  const [snooze, setSnooze] = useState(0), [modal, setModal] = useState(false);
  const h = new Date().getHours(), on = s.status === 'on', b = s.blinkRate;
  const showReminder = on && b !== null && b < 10 && s.sessionSeconds > snooze;
  const status = s.status === 'loading' ? ['Starting camera…', 'Loading the on-device face model.']
    : !on ? ['Camera is off', 'Turn monitoring on to begin.']
    : !s.faceDetected ? ['No face in view', 'Sit in front of the camera.']
    : b === null ? ['Calibrating…', 'Measuring your blink rate for 15 seconds.']
    : b >= 15 ? ['Eyes are doing well', 'Blink rate is in a comfortable range.']
    : b >= 10 ? ['Time to blink', 'Your blink rate is a little low.'] : ['Take a short break', 'Your blink rate has dropped.'];
  const level = b === null ? null : LEVELS[Math.min(2, (b >= 15 ? 0 : b >= 10 ? 1 : 2) + (s.sessionSeconds > 5400 ? 1 : 0))];
  const avg = s.sessionSeconds >= 15 ? Math.round(s.totalBlinks / (s.sessionSeconds / 60)) : null;
  const metrics: [string, string][] = [['Blink rate', dash(b, ' /min')], ['Session', hms(s.sessionSeconds)], ['Face distance (est.)', dash(s.faceDistanceCm, ' cm')], ['Status', on ? 'Active' : 'Off']];
  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-bold tracking-tight">{h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}</h1><p className="text-zinc-400">Let’s keep your eyes comfortable today.</p></header>
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="flex flex-col items-center justify-center gap-4 py-8 lg:col-span-2">
          <div key={s.blinkPulse} className={s.blinkPulse ? 'blink-flash' : ''}>
            <ProgressRing value={b === null ? 0 : (b / 20) * 100} size={200} stroke={12}>
              <div><div className="tabular-nums text-5xl font-medium">{dash(b)}</div><div className="text-xs text-zinc-500">blinks / min</div></div>
            </ProgressRing>
          </div>
          <div className="text-center"><div className="text-lg font-semibold">{status[0]}</div><div className="text-sm text-zinc-400">{status[1]}</div></div>
        </Card>
        <div className="space-y-6 lg:col-span-3">
          <Card>
            <div className="mb-4 flex items-center justify-between"><h3 className="font-semibold">Live monitoring</h3><StatusPill on={on} onText="Active" offText={s.status === 'loading' ? 'Starting' : 'Off'} /></div>
            {on ? (
              <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
                <Preview stream={stream} face={s.faceDetected} />
                <div className="grid grid-cols-2 gap-2">{metrics.map(([l, x]) => <div key={l} className="rounded-xl bg-white/[.04] p-3"><div className="tabular-nums text-lg">{x}</div><div className="text-xs text-zinc-500">{l}</div></div>)}</div>
              </div>
            ) : (
              <div className="py-4 text-center">
                <CameraOff className="mx-auto mb-3 text-zinc-500" size={28} />
                <p className="mx-auto max-w-sm text-sm text-zinc-400">
                  {s.status === 'denied' ? 'Camera access is blocked. Click the lock or camera icon in your address bar, set Camera to Allow, then try again.'
                    : s.status === 'error' ? s.error : 'BlinkGuard counts your blinks using your camera. Video is processed on this device and never uploaded.'}
                </p>
                <Button className="mt-4" onClick={enable} disabled={s.status === 'loading'}>{s.status === 'loading' ? 'Starting…' : 'Enable camera monitoring'}</Button>
              </div>
            )}
            {on && <div className="mt-4 flex items-center justify-between gap-3 text-xs text-zinc-500"><span>Keep this tab visible. Browsers slow down camera processing in background tabs.</span><Button variant="ghost" className="shrink-0 py-1.5" onClick={disable}>Turn off</Button></div>}
          </Card>
          {showReminder && (
            <Card className="toast-in border-indigo-300/30">
              <div className="flex items-start gap-3"><Eye className="mt-0.5 text-indigo-300" size={20} /><div><h3 className="font-semibold">Smart reminder</h3><p className="text-sm text-zinc-300">You haven’t blinked much in the last minute.</p></div></div>
              <div className="mt-4 flex gap-2"><Button onClick={() => setSnooze(s.sessionSeconds + 120)}>Got it</Button><Button variant="soft" onClick={() => setModal(true)}>Take a break</Button></div>
            </Card>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard icon={Clock} label="Screen time (session)" value={hms(s.sessionSeconds)} /><StatCard icon={Eye} label="Total blinks" value={String(s.totalBlinks)} />
        <StatCard icon={TrendingUp} label="Avg blink rate" value={dash(avg, ' /min')} /><StatCard icon={Coffee} label="Breaks taken" value={String(breaks)} />
        <div className="col-span-2 lg:col-span-1"><StatCard icon={Ruler} label="Face distance (est.)" value={dash(s.faceDistanceCm, ' cm')} /></div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2"><StrainMeter level={level} /><BreakTimer onDone={onBreak} /></div>
      <Modal open={modal} onClose={() => setModal(false)} title="Take a short break?">
        <p className="mb-5 text-sm text-zinc-400">Step away for a few minutes. Look at something distant and let your eyes relax.</p>
        <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setModal(false)}>Not now</Button><Button onClick={() => { setModal(false); setSnooze(s.sessionSeconds + 300); onBreak(); }}><Timer size={16} />Start 5-min break</Button></div>
      </Modal>
    </div>
  );
}
