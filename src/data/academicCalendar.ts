/**
 * Annamalai University – Academic Calendar 2026-27
 * Faculty of Engineering and Technology (FEAT), even semester.
 *
 * Working days run from 08-12-2026 (day 1) to 30-04-2027 (day 90).
 * Weekdays are working days unless listed in NON_WORKING; Saturdays and
 * Sundays are holidays unless listed in DAY_ORDERS.
 */

export const CALENDAR_TITLE = 'Academic Calendar 2026-27 · FEAT';
export const SEMESTER_START = '2026-12-08';
export const SEMESTER_END = '2027-04-30';
export const EXAMS_START = '2027-05-03';

/** Weekdays (Mon–Fri) inside the semester that are not working days. */
export const NON_WORKING: Record<string, string> = {
  '2026-12-21': 'Short vacation',
  '2026-12-22': 'Short vacation',
  '2026-12-23': 'Short vacation',
  '2026-12-24': 'Short vacation',
  '2026-12-25': 'Christmas',
  '2026-12-28': 'Short vacation',
  '2026-12-29': 'Short vacation',
  '2026-12-30': 'Short vacation',
  '2026-12-31': 'Short vacation',
  '2027-01-01': 'New Year',
  '2027-01-15': 'Thai Pongal',
  '2027-01-22': 'Thai Poosam',
  '2027-01-26': 'Republic Day',
  '2027-03-11': 'Ramzan (Id-ul-Fitr)',
  '2027-03-26': 'Good Friday',
  '2027-04-07': 'Telugu New Year',
  '2027-04-14': 'Tamil New Year & Dr. Ambedkar Birthday',
  '2027-04-19': 'Mahaveer Jayanthi',
};

/** Working Saturdays and the weekday timetable they follow (1 = Monday … 5 = Friday). */
export const DAY_ORDERS: Record<string, number> = {
  '2026-12-19': 1,
  '2027-02-20': 2,
  '2027-03-06': 3,
  '2027-04-24': 4,
};

export type EventKind = 'holiday' | 'exam' | 'semester' | 'meeting' | 'day';

export interface CalendarEvent {
  date: string;
  title: string;
  kind: EventKind;
}

const e = (date: string, title: string, kind: EventKind): CalendarEvent => ({ date, title, kind });

/** Notable dates from the calendar, Dec 2026 – Jun 2027. */
export const EVENTS: CalendarEvent[] = [
  e('2026-12-08', 'Commencement of Even Semester', 'semester'),
  e('2026-12-14', 'National Energy Conservation Day', 'day'),
  e('2026-12-19', 'First Class Committee Meeting · Monday order', 'meeting'),
  e('2026-12-20', 'Short vacation commences', 'holiday'),
  e('2026-12-25', 'Christmas', 'holiday'),
  e('2027-01-01', 'New Year', 'holiday'),
  e('2027-01-03', 'Short vacation ends', 'holiday'),
  e('2027-01-04', 'Last date for rejoining the programme', 'semester'),
  e('2027-01-15', 'Thai Pongal · National Startup Day', 'holiday'),
  e('2027-01-16', 'Thiruvalluvar Day', 'holiday'),
  e('2027-01-17', 'Uzhavar Thirunal', 'holiday'),
  e('2027-01-22', 'Thai Poosam', 'holiday'),
  e('2027-01-25', "National Voters' Day", 'day'),
  e('2027-01-26', 'Republic Day', 'holiday'),
  e('2027-01-30', 'Martyrs Day', 'holiday'),
  e('2027-02-01', 'Week for Sports Events', 'day'),
  e('2027-02-09', 'Bonded Labour System Abolition Day', 'day'),
  e('2027-02-18', 'CAT - 1', 'exam'),
  e('2027-02-19', 'CAT - 1', 'exam'),
  e('2027-02-20', 'CAT - 1 · Tuesday order', 'exam'),
  e('2027-02-21', 'World Mother Tongue Day', 'holiday'),
  e('2027-02-26', 'Second Class Committee Meeting', 'meeting'),
  e('2027-02-28', 'National Science Day', 'holiday'),
  e('2027-03-06', 'Wednesday order', 'semester'),
  e('2027-03-08', "International Women's Day", 'day'),
  e('2027-03-11', 'Ramzan (Id-ul-Fitr)', 'holiday'),
  e('2027-03-26', 'Good Friday', 'holiday'),
  e('2027-04-07', 'Telugu New Year', 'holiday'),
  e('2027-04-14', 'Tamil New Year & Dr. Ambedkar Birthday', 'holiday'),
  e('2027-04-19', 'Mahaveer Jayanthi', 'holiday'),
  e('2027-04-20', 'CAT - 2', 'exam'),
  e('2027-04-21', 'CAT - 2 · World Creativity & Innovation Day', 'exam'),
  e('2027-04-22', 'CAT - 2', 'exam'),
  e('2027-04-23', 'Week for Course Exit Survey', 'day'),
  e('2027-04-24', 'Third Class Committee Meeting · Thursday order', 'meeting'),
  e('2027-04-27', 'World Intellectual Property Day', 'day'),
  e('2027-04-30', 'Even Semester last working day', 'semester'),
  e('2027-05-01', 'May Day', 'holiday'),
  e('2027-05-03', 'Commencement of End Semester Examinations', 'exam'),
  e('2027-05-18', 'Bakrid (Id-ul-Azha)', 'holiday'),
  e('2027-05-21', 'Anti-Terrorism Day', 'day'),
  e('2027-06-05', 'World Environment Day', 'holiday'),
  e('2027-06-12', 'Anti Child Labour Day', 'holiday'),
  e('2027-06-21', 'International Yoga Day', 'day'),
  e('2027-06-26', 'Muharram', 'holiday'),
];
