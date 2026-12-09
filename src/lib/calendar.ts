import { DAY_ORDERS, EVENTS, NON_WORKING, SEMESTER_END, SEMESTER_START, type CalendarEvent } from '../data/academicCalendar';
import { addDays, weekdayOf } from './dates';

export type CalendarDay =
  | { kind: 'working'; dayNumber: number; order?: number }
  | { kind: 'off'; label: string }
  | { kind: 'outside'; when: 'before' | 'after' };

let numbers: Record<string, number> | null = null;

/** Working-day serial numbers, as printed in the calendar's "Series of Working Day" column. */
function workingNumbers(): Record<string, number> {
  if (numbers) return numbers;
  const map: Record<string, number> = {};
  let n = 0;
  for (let k = SEMESTER_START; k <= SEMESTER_END; k = addDays(k, 1)) {
    const wd = weekdayOf(k);
    const working = DAY_ORDERS[k] !== undefined || (wd >= 1 && wd <= 5 && !NON_WORKING[k]);
    if (working) map[k] = ++n;
  }
  numbers = map;
  return map;
}

export const totalWorkingDays = () => Object.keys(workingNumbers()).length;

export function eventsOn(key: string): CalendarEvent[] {
  return EVENTS.filter((e) => e.date === key);
}

export function calendarDay(key: string): CalendarDay {
  if (key < SEMESTER_START) return { kind: 'outside', when: 'before' };
  if (key > SEMESTER_END) return { kind: 'outside', when: 'after' };
  const n = workingNumbers()[key];
  if (n !== undefined) return { kind: 'working', dayNumber: n, order: DAY_ORDERS[key] };
  const holiday = eventsOn(key).find((e) => e.kind === 'holiday');
  return { kind: 'off', label: NON_WORKING[key] ?? holiday?.title ?? 'Holiday' };
}

/** A declared holiday on a weekday (not an ordinary weekend). */
export const isSpecialHoliday = (key: string) => NON_WORKING[key] !== undefined;

/** Working days from `key` (inclusive) to the end of the semester. */
export function workingDaysFrom(key: string): number {
  return Object.keys(workingNumbers()).filter((k) => k >= key).length;
}

export function nextEvent(key: string, kinds?: CalendarEvent['kind'][]): CalendarEvent | undefined {
  return EVENTS.find((e) => e.date >= key && (!kinds || kinds.includes(e.kind)));
}
