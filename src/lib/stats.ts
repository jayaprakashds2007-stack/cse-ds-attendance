import { subjectMap } from './schedule';
import type { AppData, CountMode, Status } from './types';

export interface Tally {
  attended: number;
  total: number;
  absent: number;
  cancelled: number;
}

const zero = (): Tally => ({ attended: 0, total: 0, absent: 0, cancelled: 0 });

function apply(t: Tally, status: Status, w: number) {
  if (status === 'present') {
    t.attended += w;
    t.total += w;
  } else if (status === 'absent') {
    t.absent += w;
    t.total += w;
  } else {
    t.cancelled += w;
  }
}

export function weight(mode: CountMode, hours: number) {
  return mode === 'hours' ? hours : 1;
}

export function computeStats(data: AppData) {
  const subjects = subjectMap(data);
  const overall = zero();
  const bySubject: Record<string, Tally> = {};
  for (const s of data.subjects) bySubject[s.id] = zero();
  const mode = data.settings.countMode;

  for (const rec of Object.values(data.records)) {
    if (rec.off) continue;
    const entries = [...Object.values(rec.marks), ...rec.extras];
    for (const m of entries) {
      const sub = subjects[m.subjectId];
      if (!sub) continue;
      const w = weight(mode, m.hours);
      apply(bySubject[sub.id], m.status, w);
      if (sub.tracked) apply(overall, m.status, w);
    }
  }
  return { overall, bySubject };
}

export function percent(t: Pick<Tally, 'attended' | 'total'>): number | null {
  return t.total > 0 ? (t.attended / t.total) * 100 : null;
}

export function fmtPercent(p: number | null): string {
  if (p === null) return '—';
  const r = Math.round(p * 10) / 10;
  return `${Number.isInteger(r) ? r.toFixed(0) : r.toFixed(1)}%`;
}

/** How many more hours you can miss and still stay at or above target. */
export function canSkip(attended: number, total: number, target: number): number {
  if (target <= 0) return Number.POSITIVE_INFINITY;
  const k = Math.floor((attended * 100) / target - total + 1e-9);
  return Math.max(0, k);
}

/** How many consecutive hours you must attend to reach target. */
export function needToAttend(attended: number, total: number, target: number): number {
  if (target >= 100) return attended < total ? Number.POSITIVE_INFINITY : 0;
  const n = Math.ceil((target * total - 100 * attended) / (100 - target) - 1e-9);
  return Math.max(0, n);
}

export type Health = 'none' | 'safe' | 'edge' | 'low';

export function unitLabel(mode: CountMode, n: number) {
  if (mode === 'hours') return n === 1 ? 'hr' : 'hrs';
  return n === 1 ? 'class' : 'classes';
}

export function advice(t: Tally, target: number, mode: CountMode): { health: Health; text: string } {
  if (t.total === 0) return { health: 'none', text: 'No classes marked yet' };
  const p = (t.attended / t.total) * 100;
  if (p + 1e-9 >= target) {
    const k = canSkip(t.attended, t.total, target);
    if (k === 0) return { health: 'edge', text: `On the edge — don't miss the next one` };
    return { health: 'safe', text: `You can miss ${k} ${unitLabel(mode, k)} and stay above ${target}%` };
  }
  const n = needToAttend(t.attended, t.total, target);
  if (!Number.isFinite(n)) return { health: 'low', text: `${target}% is no longer reachable` };
  return { health: 'low', text: `Attend the next ${n} ${unitLabel(mode, n)} to reach ${target}%` };
}

export interface HistoryEntry {
  key: string;
  status: Status;
  hours: number;
  extra: boolean;
}

export function subjectHistory(data: AppData, subjectId: string): HistoryEntry[] {
  const out: HistoryEntry[] = [];
  for (const [key, rec] of Object.entries(data.records)) {
    if (rec.off) continue;
    for (const m of Object.values(rec.marks)) {
      if (m.subjectId === subjectId) out.push({ key, status: m.status, hours: m.hours, extra: false });
    }
    for (const m of rec.extras) {
      if (m.subjectId === subjectId) out.push({ key, status: m.status, hours: m.hours, extra: true });
    }
  }
  return out.sort((a, b) => (a.key < b.key ? 1 : a.key > b.key ? -1 : 0));
}
