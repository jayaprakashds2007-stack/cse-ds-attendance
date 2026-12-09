import { isSpecialHoliday } from '../lib/calendar';
import { daySummary } from '../lib/schedule';
import type { AppData, Subject } from '../lib/types';
import { colors } from '../theme';

export const HOLIDAY_COLOR = '#A5B4FC';

/** Dot colour for a calendar day: green all present, red any absence, amber needs marking. */
export function dayDotColor(data: AppData, key: string, today: string, subjects: Record<string, Subject>) {
  const s = daySummary(data, key, subjects);
  switch (s.state) {
    case 'holiday':
      return HOLIDAY_COLOR;
    case 'complete':
      return s.hasAbsent ? colors.red : colors.green;
    case 'partial':
      return s.hasAbsent ? colors.red : colors.amber;
    case 'unmarked':
      return key < today && key >= data.settings.semesterStart ? colors.amber : undefined;
    default:
      return data.settings.useCalendar && isSpecialHoliday(key) && !data.records[key]?.follow ? HOLIDAY_COLOR : undefined;
  }
}
