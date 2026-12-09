import { createDefaultData, DEFAULT_PERIODS, DEFAULT_SETTINGS, DEFAULT_SLOTS, DEFAULT_SUBJECTS } from '../data/defaults';
import { isValidKey } from './dates';
import { basePlan, scheduledSlots } from './schedule';
import type { AppData, DayRecord, Extra, Mark, Settings, Slot, Status, Subject } from './types';

export const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

const emptyRecord = (): DayRecord => ({ marks: {}, extras: [] });

function isEmpty(r: DayRecord) {
  return !r.off && r.follow === undefined && Object.keys(r.marks).length === 0 && r.extras.length === 0;
}

function withRecord(d: AppData, key: string, fn: (r: DayRecord) => DayRecord): AppData {
  const cur = d.records[key] ?? emptyRecord();
  const next = fn({ ...cur, marks: { ...cur.marks }, extras: [...cur.extras] });
  if (next.off === false) delete next.off;
  if (next.follow === undefined) delete next.follow;
  const records = { ...d.records };
  if (isEmpty(next)) delete records[key];
  else records[key] = next;
  return { ...d, records };
}

export const setMark = (d: AppData, key: string, markKey: string, mark: Mark | null) =>
  withRecord(d, key, (r) => {
    if (mark) r.marks[markKey] = mark;
    else delete r.marks[markKey];
    return r;
  });

export const markAllPresent = (d: AppData, key: string) => {
  const slots = scheduledSlots(d, key);
  return withRecord(d, key, (r) => {
    for (const s of slots) {
      if (!r.marks[s.id]) r.marks[s.id] = { subjectId: s.subjectId, hours: s.length, status: 'present' };
    }
    return r;
  });
};

export const setHoliday = (d: AppData, key: string, off: boolean) =>
  withRecord(d, key, (r) => (off ? { off: true, marks: {}, extras: [] } : { ...r, off: undefined }));

export const setFollow = (d: AppData, key: string, weekday: number | undefined) => {
  const plan = basePlan(d, key);
  const same = weekday !== undefined && plan.working && plan.weekday === weekday;
  return withRecord(d, key, (r) => ({
    ...r,
    off: undefined,
    follow: weekday === undefined || same ? undefined : weekday,
    marks: {},
  }));
};

export const addExtra = (d: AppData, key: string, extra: Omit<Extra, 'id'>) =>
  withRecord(d, key, (r) => {
    r.off = undefined;
    r.extras.push({ ...extra, id: uid() });
    return r;
  });

export const setExtraStatus = (d: AppData, key: string, id: string, status: Status) =>
  withRecord(d, key, (r) => {
    r.extras = r.extras.map((e) => (e.id === id ? { ...e, status } : e));
    return r;
  });

export const removeExtra = (d: AppData, key: string, id: string) =>
  withRecord(d, key, (r) => {
    r.extras = r.extras.filter((e) => e.id !== id);
    return r;
  });

export const clearDay = (d: AppData, key: string): AppData => {
  const records = { ...d.records };
  delete records[key];
  return { ...d, records };
};

export const upsertSubject = (d: AppData, s: Subject): AppData => {
  const exists = d.subjects.some((x) => x.id === s.id);
  return { ...d, subjects: exists ? d.subjects.map((x) => (x.id === s.id ? s : x)) : [...d.subjects, s] };
};

export const deleteSubject = (d: AppData, id: string): AppData => {
  const records: AppData['records'] = {};
  for (const [key, rec] of Object.entries(d.records)) {
    const marks: DayRecord['marks'] = {};
    for (const [k, m] of Object.entries(rec.marks)) if (m.subjectId !== id) marks[k] = m;
    const next: DayRecord = { ...rec, marks, extras: rec.extras.filter((e) => e.subjectId !== id) };
    if (!isEmpty(next)) records[key] = next;
  }
  return {
    ...d,
    subjects: d.subjects.filter((s) => s.id !== id),
    slots: d.slots.filter((s) => s.subjectId !== id),
    records,
  };
};

export const upsertSlot = (d: AppData, slot: Slot): AppData => {
  const exists = d.slots.some((x) => x.id === slot.id);
  return { ...d, slots: exists ? d.slots.map((x) => (x.id === slot.id ? slot : x)) : [...d.slots, slot] };
};

export const deleteSlot = (d: AppData, id: string): AppData => ({ ...d, slots: d.slots.filter((s) => s.id !== id) });

export const updateSettings = (d: AppData, patch: Partial<Settings>): AppData => ({
  ...d,
  settings: { ...d.settings, ...patch },
});

export const eraseRecords = (d: AppData): AppData => ({ ...d, records: {} });

export const restoreTimetable = (d: AppData): AppData => ({
  ...d,
  subjects: DEFAULT_SUBJECTS.map((x) => ({ ...x })),
  periods: DEFAULT_PERIODS.map((x) => ({ ...x })),
  slots: DEFAULT_SLOTS.map((x) => ({ ...x })),
});

/** Validate and normalise data loaded from storage or a backup. Throws on bad input. */
export function parseData(raw: unknown): AppData {
  if (!raw || typeof raw !== 'object') throw new Error('Not a backup file');
  const r = raw as Partial<AppData>;
  if (!Array.isArray(r.subjects) || !Array.isArray(r.slots) || typeof r.records !== 'object' || !r.records) {
    throw new Error('Backup is missing subjects, timetable or records');
  }
  const base = createDefaultData();
  const records: AppData['records'] = {};
  for (const [key, rec] of Object.entries(r.records as Record<string, DayRecord>)) {
    if (!isValidKey(key) || !rec || typeof rec !== 'object') continue;
    records[key] = {
      ...(rec.off ? { off: true } : {}),
      ...(typeof rec.follow === 'number' ? { follow: rec.follow } : {}),
      marks: rec.marks && typeof rec.marks === 'object' ? rec.marks : {},
      extras: Array.isArray(rec.extras) ? rec.extras : [],
    };
  }
  const settings = { ...DEFAULT_SETTINGS, ...(r.settings ?? {}) };
  if (!isValidKey(settings.semesterStart)) settings.semesterStart = DEFAULT_SETTINGS.semesterStart;
  return {
    version: 1,
    subjects: r.subjects,
    periods: Array.isArray(r.periods) && r.periods.length ? r.periods : base.periods,
    slots: r.slots,
    records,
    settings,
  };
}
