import { calendarDay } from './calendar';
import { addDays, DAY_LONG, weekdayOf } from './dates';
import type { AppData, Slot, Status, Subject } from './types';

export interface DayItem {
  /** Unique within a day. */
  key: string;
  kind: 'slot' | 'orphan' | 'extra';
  subjectId: string;
  hours: number;
  status?: Status;
  /** Present for kind 'slot'. */
  slot?: Slot;
  /** Mark key for kind 'slot' / 'orphan'. */
  markKey?: string;
  /** Present for kind 'extra'. */
  extraId?: string;
}

export function subjectMap(data: AppData): Record<string, Subject> {
  const m: Record<string, Subject> = {};
  for (const s of data.subjects) m[s.id] = s;
  return m;
}

export interface BasePlan {
  /** Whether classes run on this date before any manual change. */
  working: boolean;
  /** Timetable weekday that applies (a Saturday can follow Monday's order). */
  weekday: number;
  /** Why there are no classes, when `working` is false. */
  reason?: string;
  /** Working-day number from the academic calendar. */
  dayNumber?: number;
  /** True when the academic calendar set a day order. */
  dayOrder?: boolean;
}

/** What a date looks like from the academic calendar alone. */
export function basePlan(data: AppData, key: string): BasePlan {
  const wd = weekdayOf(key);
  if (!data.settings.useCalendar) return { working: true, weekday: wd };
  const c = calendarDay(key);
  if (c.kind === 'working') {
    return { working: true, weekday: c.order ?? wd, dayNumber: c.dayNumber, dayOrder: c.order !== undefined };
  }
  if (c.kind === 'off') return { working: false, weekday: wd, reason: c.label };
  return {
    working: false,
    weekday: wd,
    reason: c.when === 'before' ? 'Semester not started' : 'Semester classes are over',
  };
}

export function effectiveWeekday(data: AppData, key: string): number {
  return data.records[key]?.follow ?? basePlan(data, key).weekday;
}

export function dayOrderLabel(weekday: number) {
  return `${DAY_LONG[weekday]} order`;
}

export function slotsForWeekday(data: AppData, weekday: number): Slot[] {
  return data.slots.filter((s) => s.day === weekday).sort((a, b) => a.start - b.start);
}

export function scheduledSlots(data: AppData, key: string): Slot[] {
  const rec = data.records[key];
  if (rec?.off) return [];
  if (rec?.follow !== undefined) return slotsForWeekday(data, rec.follow);
  const plan = basePlan(data, key);
  return plan.working ? slotsForWeekday(data, plan.weekday) : [];
}

export function dayItems(data: AppData, key: string): DayItem[] {
  const rec = data.records[key];
  const slots = scheduledSlots(data, key);
  const items: DayItem[] = slots.map((slot) => ({
    key: `slot-${slot.id}`,
    kind: 'slot',
    subjectId: slot.subjectId,
    hours: slot.length,
    status: rec?.marks[slot.id]?.status,
    slot,
    markKey: slot.id,
  }));
  if (rec && !rec.off) {
    const slotIds = new Set(slots.map((s) => s.id));
    for (const [markKey, mark] of Object.entries(rec.marks)) {
      if (slotIds.has(markKey)) continue;
      items.push({
        key: `orphan-${markKey}`,
        kind: 'orphan',
        subjectId: mark.subjectId,
        hours: mark.hours,
        status: mark.status,
        markKey,
      });
    }
    for (const ex of rec.extras) {
      items.push({
        key: `extra-${ex.id}`,
        kind: 'extra',
        subjectId: ex.subjectId,
        hours: ex.hours,
        status: ex.status,
        extraId: ex.id,
      });
    }
  }
  return items;
}

export type DayState = 'none' | 'holiday' | 'unmarked' | 'partial' | 'complete';

export interface DaySummary {
  state: DayState;
  hasAbsent: boolean;
  marked: number;
  total: number;
}

/** Status of a day, counting only subjects that are tracked. */
export function daySummary(data: AppData, key: string, subjects = subjectMap(data)): DaySummary {
  const rec = data.records[key];
  if (rec?.off) return { state: 'holiday', hasAbsent: false, marked: 0, total: 0 };
  const items = dayItems(data, key).filter((i) => subjects[i.subjectId]?.tracked);
  const hasAbsent = items.some((i) => i.status === 'absent');
  if (items.length === 0) return { state: 'none', hasAbsent, marked: 0, total: 0 };
  const marked = items.filter((i) => i.status).length;
  const state: DayState = marked === items.length ? 'complete' : marked > 0 ? 'partial' : 'unmarked';
  return { state, hasAbsent, marked, total: items.length };
}

/** Past days (from semester start up to yesterday) that still have unmarked classes. */
export function pendingDays(data: AppData, today: string, limit = 240): string[] {
  const subjects = subjectMap(data);
  const out: string[] = [];
  let key = data.settings.semesterStart;
  const earliest = addDays(today, -limit);
  if (key < earliest) key = earliest;
  while (key < today) {
    const st = daySummary(data, key, subjects).state;
    if (st === 'unmarked' || st === 'partial') out.push(key);
    key = addDays(key, 1);
  }
  return out;
}

/** Number of free consecutive periods starting at `start` on `day`, ignoring `ignoreSlotId`. */
export function freeRun(data: AppData, day: number, start: number, ignoreSlotId?: string): number {
  const occupied = new Set<number>();
  for (const s of data.slots) {
    if (s.day !== day || s.id === ignoreSlotId) continue;
    for (let p = s.start; p < s.start + s.length; p++) occupied.add(p);
  }
  let n = 0;
  for (let p = start; p < data.periods.length && !occupied.has(p); p++) n++;
  return n;
}
