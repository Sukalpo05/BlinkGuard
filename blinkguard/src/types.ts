export type Page = 'dashboard' | 'analytics' | 'history' | 'settings';
export type Strain = 'Comfortable' | 'Moderate' | 'High';
export type Range = 'today' | 'week' | 'month';
export type NoticeKind = 'blink' | 'break' | 'close' | 'long' | 'monitor';
export type CamStatus = 'off' | 'loading' | 'on' | 'denied' | 'error';
/** What the UI needs from any monitoring source (browser vision now; native module later). */
export interface MonitorSnapshot { status: CamStatus; faceDetected: boolean; blinkRate: number | null; sessionSeconds: number; faceDistanceCm: number | null; totalBlinks: number; blinkPulse: number; error: string }
export interface Session { id: string; date: string; screenTime: string; blinkRate: number; breaks: number; strain: Strain }
