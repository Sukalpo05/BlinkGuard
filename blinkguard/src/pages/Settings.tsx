import { ReactNode, useState } from 'react';
import { Lock } from 'lucide-react';
import type { NoticeKind } from '../types';
import { NOTICES } from '../data/mock';
import { setSetting, useSettings } from '../settings';
import { Button, Card, Modal, NotificationCard, Segmented, Toggle } from '../components/ui';

const Row = ({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) => (
  <div className="flex items-center justify-between gap-4 border-b border-white/5 py-3.5 last:border-0"><div><div className="text-sm font-semibold">{title}</div>{desc && <div className="text-sm text-zinc-500">{desc}</div>}</div>{children}</div>
);
const Select = ({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: string[] }) => (
  <select value={value} onChange={e => onChange(e.target.value)} className="rounded-xl border border-white/10 bg-[#14141c] px-3 py-2 text-sm">{options.map(o => <option key={o}>{o}</option>)}</select>
);

export function Settings({ monitoring, setMonitoring }: { monitoring: boolean; setMonitoring: (v: boolean) => void }) {
  const s = useSettings(); const set = setSetting;
  const [perm, setPerm] = useState(false);
  return (
    <div className="max-w-3xl space-y-6">
      <header><h1 className="text-3xl font-extrabold tracking-tight">Settings</h1><p className="text-zinc-400">Tune reminders and privacy.</p></header>
      <Card>
        <Row title="Webcam monitoring" desc="Turn camera-based monitoring on or off."><Toggle label="Webcam monitoring" checked={monitoring} onChange={setMonitoring} /></Row>
        <Row title="Start monitoring automatically" desc="Begin when BlinkGuard opens."><Toggle label="Auto start" checked={s.auto} onChange={v => set('auto', v)} /></Row>
        <Row title="Blink reminders"><Select value={s.blink} onChange={v => set('blink', v)} options={['Every 30 sec', 'Every 1 min', 'Every 2 min']} /></Row>
        <Row title="Break reminders"><Select value={s.brk} onChange={v => set('brk', v)} options={['Every 20 min', 'Every 30 min', 'Every 60 min']} /></Row>
        <Row title="20-20-20 rule" desc="Prompt a 20-second look-away break."><Toggle label="20-20-20 rule" checked={s.rule} onChange={v => set('rule', v)} /></Row>
        <Row title="Desktop notifications"><Toggle label="Notifications" checked={s.notif} onChange={v => { set('notif', v); if (v && 'Notification' in window) Notification.requestPermission(); }} /></Row>
        <Row title="Notification sound"><Toggle label="Sound" checked={s.sound} onChange={v => set('sound', v)} /></Row>
        <Row title="Camera permission" desc="Your browser asks the first time you turn monitoring on."><Button variant="soft" onClick={() => setPerm(true)}>Review</Button></Row>
        <Row title="Theme"><Segmented value={s.theme} onChange={v => set('theme', v)} options={[['dark', 'Dark'], ['light', 'Light'], ['system', 'System']]} /></Row>
      </Card>
      <Card>
        <div className="mb-2 flex items-center gap-2 font-semibold"><Lock size={16} className="text-indigo-300" />Privacy</div>
        <p className="text-sm text-zinc-400">Face detection runs in your browser, on your device. Video frames are never uploaded or saved. BlinkGuard is a wellness and awareness tool, not a medical diagnostic system.</p>
      </Card>
      <Card>
        <div className="mb-4 font-semibold">Notification styles</div>
        <div className="grid gap-3 sm:grid-cols-2">{(Object.keys(NOTICES) as NoticeKind[]).map(k => <NotificationCard key={k} kind={k} {...NOTICES[k]} />)}</div>
      </Card>
      <Modal open={perm} onClose={() => setPerm(false)} title="Camera permission">
        <p className="mb-5 text-sm text-zinc-400">Blink detection needs camera access. If you blocked it, click the lock or camera icon in the address bar, set Camera to Allow, then turn monitoring on again.</p>
        <div className="flex justify-end"><Button onClick={() => setPerm(false)}>Close</Button></div>
      </Modal>
    </div>
  );
}
