import type { EventKind } from '../data/academicCalendar';
import { colors } from '../theme';
import type { IconName } from './ui';

export const EVENT_TONE: Record<EventKind, { bg: string; fg: string; icon: IconName; label: string }> = {
  exam: { bg: colors.redSoft, fg: '#991B1B', icon: 'document-text', label: 'Exam' },
  holiday: { bg: '#E0E7FF', fg: colors.primaryDark, icon: 'sunny', label: 'Holiday' },
  meeting: { bg: colors.amberSoft, fg: '#92400E', icon: 'people', label: 'Meeting' },
  semester: { bg: colors.greenSoft, fg: '#166534', icon: 'school', label: 'Semester' },
  day: { bg: colors.graySoft, fg: colors.text, icon: 'flag', label: 'Day' },
};
