import type { NoticeKind, Range, Session, Strain } from '../types';

export const NOTICES: Record<NoticeKind, { title: string; body: string }> = {
  blink: { title: 'Time to blink', body: "You haven't blinked much in the last minute." },
  break: { title: 'Take a short break', body: 'Look away from the screen for a moment.' },
  close: { title: "You're sitting too close", body: 'Move back to about an arm’s length from the screen.' },
  long: { title: 'Long screen session', body: "You've been on screen for over 90 minutes." },
  monitor: { title: 'Monitoring started', body: 'BlinkGuard is watching your screen habits.' },
};

export const TODAY_STATS = { screenTime: '5h 42m', totalBlinks: '4,218', avgBlink: '13 /min', breaks: '7', longest: '01:24:32' };
export const STRAIN_TODAY: Strain = 'Moderate';

const mk = (labels: string[], screen: number[], blink: number[], breaks: number[], strain: number[]) =>
  labels.map((label, i) => ({ label, screen: screen[i], blink: blink[i], breaks: breaks[i], strain: strain[i] }));

export const ANALYTICS: Record<Range, { data: ReturnType<typeof mk>; summary: [string, string][] }> = {
  today: { data: mk(['8am', '10am', '12pm', '2pm', '4pm', '6pm', '8pm'], [1.6, 1.9, 1.2, 1.8, 1.7, 1.1, 0.6], [16, 14, 15, 11, 10, 13, 15], [1, 1, 2, 0, 1, 1, 1], [25, 38, 30, 62, 68, 48, 35]),
    summary: [['Screen time', '5h 42m'], ['Avg session', '58 min'], ['Avg blink rate', '13 /min'], ['Breaks', '7']] },
  week: { data: mk(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], [7.1, 6.4, 8.2, 7.6, 5.7, 3.1, 2.4], [14, 15, 12, 13, 14, 17, 18], [9, 8, 6, 7, 7, 3, 2], [55, 42, 74, 66, 50, 22, 18]),
    summary: [['Screen time', '40h 30m'], ['Avg session', '1h 04m'], ['Avg blink rate', '14 /min'], ['Breaks', '42']] },
  month: { data: mk(['Week 1', 'Week 2', 'Week 3', 'Week 4'], [38, 42, 36, 40], [14, 13, 15, 14], [40, 36, 44, 42], [52, 61, 44, 50]),
    summary: [['Screen time', '156h'], ['Avg session', '1h 01m'], ['Avg blink rate', '14 /min'], ['Breaks', '162']] },
};

const lv = (n: number): Strain => (n < 35 ? 'Comfortable' : n < 65 ? 'Moderate' : 'High');
export const SESSIONS: Session[] = ([
  ['Today', '5h 42m', 13, 7, 52], ['Yesterday', '7h 10m', 12, 6, 71], ['Mon, 28 Sep', '6h 24m', 14, 8, 44], ['Sun, 27 Sep', '2h 20m', 18, 2, 18],
  ['Sat, 26 Sep', '3h 05m', 17, 3, 22], ['Fri, 25 Sep', '5h 45m', 14, 7, 48], ['Thu, 24 Sep', '7h 36m', 11, 5, 78], ['Wed, 23 Sep', '8h 12m', 12, 6, 69],
] as [string, string, number, number, number][]).map(([date, screenTime, blinkRate, breaks, s], i) => ({ id: String(i), date, screenTime, blinkRate, breaks, strain: lv(s) }));
