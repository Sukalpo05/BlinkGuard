import { useCallback, useEffect, useRef, useState } from 'react';
import type { NoticeKind, Page } from './types';
import { NOTICES } from './data/mock';
import { useVision } from './services/vision';
import { getSettings, mins, useSettings } from './settings';
import { Sidebar } from './components/Sidebar';
import { NotificationCard } from './components/ui';
import { Dashboard } from './pages/Dashboard';
import { Analytics } from './pages/Analytics';
import { History } from './pages/History';
import { Settings } from './pages/Settings';
import { Onboarding } from './pages/Onboarding';

type Toast = { id: number; kind: NoticeKind; title: string; body: string };
export default function App() {
  const [page, setPage] = useState<Page>('dashboard'), [breaks, setBreaks] = useState(0), [toasts, setToasts] = useState<Toast[]>([]);
  const [onboarded, setOnboarded] = useState(() => localStorage.getItem('blinkguard:onboarded') === '1');
  const v = useVision(), st = useSettings(), snap = v.snap, on = snap.status === 'on';
  const dismiss = (id: number) => setToasts(t => t.filter(x => x.id !== id));
  const notify = useCallback((kind: NoticeKind, over?: Partial<{ title: string; body: string }>) => {
    const n = { ...NOTICES[kind], ...over }, id = Date.now() + Math.random();
    setToasts(t => [...t.slice(-2), { id, kind, ...n }]); setTimeout(() => dismiss(id), 5000);
    if (document.hidden && getSettings().notif && 'Notification' in window && Notification.permission === 'granted') new Notification(n.title, { body: n.body });
  }, []);

  const prev = useRef(snap.status);
  useEffect(() => {
    if (prev.current !== 'on' && snap.status === 'on') notify('monitor');
    if (prev.current === 'on' && snap.status !== 'on') notify('monitor', { title: 'Monitoring stopped', body: 'The camera has been released.' });
    prev.current = snap.status;
  }, [snap.status, notify]);

  const last = useRef<Partial<Record<NoticeKind, number>>>({});
  useEffect(() => {
    if (!on || !snap.faceDetected || !st.notif) return;
    const fire = (k: NoticeKind, gapMin: number) => { const t = Date.now(); if (t - (last.current[k] ?? 0) < gapMin * 60000) return; last.current[k] = t; notify(k); };
    if (snap.blinkRate !== null && snap.blinkRate < 10) fire('blink', mins(st.blink));
    if (snap.faceDistanceCm !== null && snap.faceDistanceCm < 40) fire('close', 5);
    if (snap.sessionSeconds >= mins(st.brk) * 60) fire('break', mins(st.brk));
    if (snap.sessionSeconds > 5400) fire('long', 30);
  }, [snap, on, st, notify]);

  useEffect(() => { // auto-start only if the browser already remembers camera permission
    if (!onboarded || !getSettings().auto) return;
    navigator.permissions?.query({ name: 'camera' as PermissionName }).then(p => { if (p.state === 'granted') v.enable(); }).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!onboarded) return <Onboarding onDone={cam => { localStorage.setItem('blinkguard:onboarded', '1'); setOnboarded(true); if (cam) v.enable(); }} />;
  const toggle = (want: boolean) => (want ? v.enable() : v.disable());
  return (
    <>
      <Sidebar page={page} setPage={setPage} monitoring={on} toggleMonitoring={() => toggle(!on)} />
      <main className="mx-auto max-w-6xl p-5 pb-24 md:ml-64 md:p-8 md:pb-8">
        {page === 'dashboard' && <Dashboard v={v} breaks={breaks} onBreak={() => { setBreaks(b => b + 1); notify('break', { title: 'Break complete', body: 'Nice. Your eyes had a rest.' }); }} />}
        {page === 'analytics' && <Analytics />}
        {page === 'history' && <History />}
        {page === 'settings' && <Settings monitoring={on || snap.status === 'loading'} setMonitoring={toggle} />}
      </main>
      <div className="fixed right-4 top-4 z-50 flex flex-col gap-3">{toasts.map(t => <div key={t.id} className="toast-in"><NotificationCard kind={t.kind} title={t.title} body={t.body} onClose={() => dismiss(t.id)} /></div>)}</div>
    </>
  );
}
