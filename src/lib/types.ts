export type Status = 'present' | 'absent' | 'cancelled';

/** 0 = Sunday … 6 = Saturday (same as Date.getDay()). */
export type Weekday = number;

export interface Period {
  /** 24h "HH:MM" */
  start: string;
  end: string;
}

export interface Subject {
  id: string;
  /** Short code shown on badges, e.g. "A", "G1", "P&T". */
  short: string;
  /** Course code, e.g. "22DSPC601". */
  code: string;
  name: string;
  /** e.g. "Core", "Professional Elective III", "Lab". */
  category: string;
  faculty: string;
  room: string;
  color: string;
  /** Whether this subject counts toward the attendance percentage. */
  tracked: boolean;
}

export interface Slot {
  id: string;
  day: Weekday;
  subjectId: string;
  /** Index into periods (0-based). */
  start: number;
  /** Number of consecutive periods. */
  length: number;
}

export interface Mark {
  subjectId: string;
  hours: number;
  status: Status;
}

export interface Extra extends Mark {
  id: string;
}

export interface DayRecord {
  /** Holiday / no college. */
  off?: boolean;
  /** Follow another weekday's timetable (e.g. a working Saturday). */
  follow?: Weekday;
  /** Marks keyed by slot id. */
  marks: Record<string, Mark>;
  extras: Extra[];
}

export type CountMode = 'hours' | 'sessions';

export interface Settings {
  studentName: string;
  /** Stored upper-case, e.g. "2205110123". */
  rollNo: string;
  className: string;
  target: number;
  countMode: CountMode;
  /** "YYYY-MM-DD" */
  semesterStart: string;
  /** Apply the university academic calendar (holidays, Saturday day orders). */
  useCalendar: boolean;
  reminderOn: boolean;
  reminderHour: number;
  reminderMinute: number;
}

export interface AppData {
  version: 1;
  subjects: Subject[];
  periods: Period[];
  slots: Slot[];
  records: Record<string, DayRecord>;
  settings: Settings;
}
