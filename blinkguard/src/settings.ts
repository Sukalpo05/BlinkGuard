import { useSyncExternalStore } from 'react';
export interface Settings { rule: boolean; notif: boolean; sound: boolean; auto: boolean; blink: string; brk: string; theme: string }
const KEY = 'blinkguard:settings';
const DEFAULTS: Settings = { rule: true, notif: true, sound: false, auto: true, blink: 'Every 1 min', brk: 'Every 30 min', theme: 'dark' };
let cur: Settings = (() => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return DEFAULTS; } })();
const subs = new Set<() => void>();
export const getSettings = () => cur;
export function setSetting<K extends keyof Settings>(k: K, v: Settings[K]) { cur = { ...cur, [k]: v }; try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch { /* storage blocked */ } subs.forEach(f => f()); }
export const useSettings = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => cur);
export const mins = (s: string) => (s.includes('sec') ? parseInt(s.replace(/\D/g, '')) / 60 : parseInt(s.replace(/\D/g, '')));
