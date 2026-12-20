import { ButtonHTMLAttributes, ReactNode, useEffect } from 'react';
import { Activity, Clock, Coffee, Eye, ScanFace, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { NoticeKind } from '../types';

export const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
export const hms = (n: number) => [n / 3600, (n % 3600) / 60, n % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':');

export const Card = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cx('rounded-2xl border border-white/[.08] bg-[#111117] p-5', className)}>{children}</div>
);

export const Button = ({ variant = 'primary', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'soft' | 'ghost' }) => (
  <button {...p} className={cx('inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-300 disabled:opacity-50',
    variant === 'primary' && 'bg-indigo-300 text-[#0b0b10] hover:bg-indigo-200',
    variant === 'soft' && 'bg-white/10 text-white hover:bg-white/15',
    variant === 'ghost' && 'text-zinc-400 hover:bg-white/5 hover:text-white', className)} />
);

export const Toggle = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
    className={cx('relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-300', checked ? 'bg-indigo-400' : 'bg-white/15')}>
    <span className={cx('absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform', checked && 'translate-x-5')} />
  </button>
);

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-xl border border-white/10 bg-white/5 p-1">
      {options.map(([v, l]) => (
        <button key={v} onClick={() => onChange(v)} className={cx('rounded-lg px-3.5 py-1.5 text-sm font-medium transition', value === v ? 'bg-indigo-300 text-[#0b0b10]' : 'text-zinc-400 hover:text-white')}>{l}</button>
      ))}
    </div>
  );
}

export function ProgressRing({ value, size = 180, stroke = 12, children }: { value: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, v = Math.min(100, Math.max(0, value));
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs><linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a5b4fc" /><stop offset="1" stopColor="#a5b4fc" /></linearGradient></defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#ring)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} className="transition-[stroke-dashoffset] duration-700 ease-out" />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export const StatCard = ({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) => (
  <Card className="p-4 transition hover:border-indigo-300/30">
    <Icon size={18} className="text-indigo-300" />
    <div className="mt-3 text-2xl font-bold tracking-tight">{value}</div>
    <div className="text-sm text-zinc-400">{label}</div>
  </Card>
);

export const StatusPill = ({ on, onText, offText }: { on: boolean; onText: string; offText: string }) => (
  <span className={cx('inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold', on ? 'bg-emerald-400/10 text-emerald-300' : 'bg-white/10 text-zinc-400')}>
    <span className={cx('h-1.5 w-1.5 rounded-full', on ? 'animate-pulse bg-emerald-400' : 'bg-zinc-500')} />{on ? onText : offText}
  </span>
);

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => { if (!open) return; const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()} className="toast-in w-full max-w-md rounded-2xl border border-white/10 bg-[#14141c] p-6 shadow-2xl">
        <div className="mb-3 flex items-center justify-between"><h3 className="text-lg font-bold">{title}</h3><button onClick={onClose} aria-label="Close" className="text-zinc-400 hover:text-white"><X size={18} /></button></div>
        {children}
      </div>
    </div>
  );
}

const KINDS: Record<NoticeKind, LucideIcon> = { blink: Eye, break: Coffee, close: ScanFace, long: Clock, monitor: Activity };
export const NotificationCard = ({ kind, title, body, onClose }: { kind: NoticeKind; title: string; body: string; onClose?: () => void }) => {
  const Icon = KINDS[kind];
  return (
    <div className="flex w-80 max-w-full items-start gap-3 rounded-2xl border border-white/10 bg-[#171722]/90 p-4 shadow-2xl">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo-300/10 text-indigo-200"><Icon size={18} /></div>
      <div className="min-w-0 flex-1"><div className="text-sm font-semibold">{title}</div><div className="text-sm text-zinc-400">{body}</div></div>
      {onClose && <button onClick={onClose} aria-label="Dismiss" className="text-zinc-500 hover:text-white"><X size={16} /></button>}
    </div>
  );
};
