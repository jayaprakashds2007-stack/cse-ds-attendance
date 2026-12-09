import type { AppData, Period, Settings, Slot, Subject } from '../lib/types';

/**
 * Timetable: Annamalai University, Dept. of CSE
 * B.E. CSE (Data Science), Semester VI, Hall 2317 (dated 08.12.2026)
 */

export const DEFAULT_PERIODS: Period[] = [
  { start: '08:30', end: '09:30' },
  { start: '09:30', end: '10:30' },
  { start: '10:40', end: '11:40' },
  { start: '11:40', end: '12:40' },
  // Lunch 12:40 – 01:30
  { start: '13:30', end: '14:30' },
  { start: '14:30', end: '15:30' },
  { start: '15:30', end: '16:30' },
];

/** Index of the first period after lunch. */
export const LUNCH_AFTER_INDEX = 3;
export const LUNCH_LABEL = { start: '12:40', end: '13:30' };

export const DEFAULT_SUBJECTS: Subject[] = [
  {
    id: 'A',
    short: 'A',
    code: '22DSPC601',
    name: 'Data Analysis with R',
    category: 'Core',
    faculty: 'Dr. M. Balasubramanian',
    room: 'Hall 2317',
    color: '#4F46E5',
    tracked: true,
  },
  {
    id: 'B',
    short: 'B',
    code: '22DSPC602',
    name: 'Cloud Computing',
    category: 'Core',
    faculty: 'Dr. G. Ramachandran',
    room: 'Hall 2317',
    color: '#0891B2',
    tracked: true,
  },
  {
    id: 'C',
    short: 'C',
    code: '22DSPE603',
    name: 'Business Intelligence',
    category: 'Professional Elective III',
    faculty: 'Dr. P. Sudhakar',
    room: 'Hall 2317',
    color: '#7C3AED',
    tracked: true,
  },
  {
    id: 'D',
    short: 'D',
    code: '22DSPE604',
    name: 'Web Analytics',
    category: 'Professional Elective IV',
    faculty: 'Dr. K. T. Meena Abarna',
    room: 'Hall 2317',
    color: '#DB2777',
    tracked: true,
  },
  {
    id: 'E',
    short: 'E',
    code: '22DSPE605',
    name: 'Predictive Analytics',
    category: 'Professional Elective V',
    faculty: 'Dr. M. Govindarajan',
    room: 'Hall 2317',
    color: '#EA580C',
    tracked: true,
  },
  {
    id: 'F',
    short: 'F',
    code: '22EEOE606',
    name: 'Soft Computing Techniques',
    category: 'Open Elective II',
    faculty: 'Dept. of EEE',
    room: 'Hall 2317',
    color: '#059669',
    tracked: true,
  },
  {
    id: 'G1',
    short: 'G1',
    code: '22DSCP607',
    name: 'Data Analysis with R Lab',
    category: 'Lab',
    faculty: 'Dr. MB (I/C), Dr. SS, Dr. KTM',
    room: 'Ground Floor Lab',
    color: '#2563EB',
    tracked: true,
  },
  {
    id: 'G2',
    short: 'G2',
    code: '22DSCP608',
    name: 'Cloud Computing Lab',
    category: 'Lab',
    faculty: 'Dr. GR (I/C), Dr. MKG, Dr. RS, Dr. TS',
    room: 'UG Lab 1/2',
    color: '#0D9488',
    tracked: true,
  },
  {
    id: 'PT',
    short: 'P&T',
    code: 'P&T',
    name: 'Placement and Training',
    category: 'Training',
    faculty: 'Dr. PD & Dr. SM',
    room: 'IoT Lab',
    color: '#CA8A04',
    tracked: true,
  },
  {
    id: 'TNSDC',
    short: 'TNSDC',
    code: 'TNSDC',
    name: 'Tamil Nadu Skill Development Corporation',
    category: 'Training',
    faculty: 'TNSDC',
    room: 'TNSDC Lab',
    color: '#9333EA',
    tracked: true,
  },
  {
    id: 'LIB',
    short: 'LIB',
    code: 'Library',
    name: 'Library',
    category: 'Library',
    faculty: 'Dr. T. Suresh',
    room: 'Library',
    color: '#64748B',
    tracked: false,
  },
];

const s = (day: number, subjectId: string, start: number, length = 1): Slot => ({
  id: `d${day}-p${start}`,
  day,
  subjectId,
  start,
  length,
});

export const DEFAULT_SLOTS: Slot[] = [
  // Monday
  s(1, 'TNSDC', 0, 2),
  s(1, 'F', 2),
  s(1, 'B', 3),
  s(1, 'PT', 4, 3),
  // Tuesday
  s(2, 'G1', 1, 3),
  s(2, 'E', 4),
  s(2, 'D', 5),
  s(2, 'LIB', 6),
  // Wednesday
  s(3, 'F', 0),
  s(3, 'E', 1),
  s(3, 'B', 2),
  s(3, 'D', 3),
  s(3, 'A', 4),
  s(3, 'C', 5),
  // Thursday
  s(4, 'C', 1),
  s(4, 'D', 2),
  s(4, 'A', 3),
  s(4, 'G2', 4, 3),
  // Friday
  s(5, 'A', 1),
  s(5, 'E', 2),
  s(5, 'C', 3),
  s(5, 'B', 4),
  s(5, 'F', 5),
];

export const DEFAULT_SETTINGS: Settings = {
  studentName: '',
  rollNo: '',
  className: 'B.E. CSE (Data Science) · Sem VI',
  target: 75,
  countMode: 'hours',
  semesterStart: '2026-12-08',
  useCalendar: true,
  reminderOn: false,
  reminderHour: 16,
  reminderMinute: 45,
};

export function createDefaultData(): AppData {
  return {
    version: 1,
    subjects: DEFAULT_SUBJECTS.map((x) => ({ ...x })),
    periods: DEFAULT_PERIODS.map((x) => ({ ...x })),
    slots: DEFAULT_SLOTS.map((x) => ({ ...x })),
    records: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}
