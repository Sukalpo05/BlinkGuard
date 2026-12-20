import { BarChart3, History, LayoutDashboard, Settings } from 'lucide-react';
import type { Page } from '../types';
import { StatusPill, cx } from './ui';

const NAV = [['dashboard', 'Dashboard', LayoutDashboard], ['analytics', 'Analytics', BarChart3], ['history', 'History', History], ['settings', 'Settings', Settings]] as const;

export function Sidebar({ page, setPage, monitoring, toggleMonitoring }: { page: Page; setPage: (p: Page) => void; monitoring: boolean; toggleMonitoring: () => void }) {
  return (
    <>
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-white/10 bg-black/30 p-4 md:flex">
        <div className="mb-8 flex items-center gap-2.5 px-2 pt-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-300 text-[#0b0b10] "><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M2 14c3-6 7-8 10-8s7 2 10 8"/><circle cx="12" cy="15" r="3" fill="currentColor"/></svg></div>
          <span className="text-lg font-extrabold tracking-tight">BlinkGuard</span>
        </div>
        <nav className="flex flex-col gap-1">
          {NAV.map(([id, label, Icon]) => (
            <button key={id} onClick={() => setPage(id)} className={cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition', page === id ? 'bg-white/[.07] text-white' : 'text-zinc-400 hover:bg-white/5 hover:text-white')}>
              <Icon size={18} className={page === id ? 'text-indigo-300' : ''} />{label}
            </button>
          ))}
        </nav>
        <div className="mt-auto space-y-3 rounded-2xl border border-white/10 bg-white/5 p-3">
          <button onClick={toggleMonitoring} className="w-full text-left" aria-label="Toggle monitoring"><StatusPill on={monitoring} onText="Monitoring on" offText="Monitoring paused" /></button>
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-indigo-300 text-[#0b0b10] text-sm font-bold">AM</div>
            <div><div className="text-sm font-semibold">Alex Morgan</div><div className="text-xs text-zinc-500">Demo profile</div></div>
          </div>
        </div>
      </aside>
      <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-white/10 bg-black/70 p-2 md:hidden">
        {NAV.map(([id, label, Icon]) => (
          <button key={id} onClick={() => setPage(id)} className={cx('flex flex-col items-center gap-1 rounded-lg px-3 py-1 text-[11px]', page === id ? 'text-indigo-300' : 'text-zinc-500')}><Icon size={20} />{label}</button>
        ))}
      </nav>
    </>
  );
}
