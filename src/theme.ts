import type { Health } from './lib/stats';
import type { Status } from './lib/types';

export const colors = {
  bg: '#F4F5FB',
  card: '#FFFFFF',
  text: '#111827',
  muted: '#6B7280',
  faint: '#9CA3AF',
  border: '#E5E7EB',
  primary: '#4F46E5',
  primaryDark: '#3730A3',
  primarySoft: '#EEF2FF',
  green: '#16A34A',
  greenSoft: '#DCFCE7',
  red: '#DC2626',
  redSoft: '#FEE2E2',
  amber: '#D97706',
  amberSoft: '#FEF3C7',
  gray: '#6B7280',
  graySoft: '#F3F4F6',
};

export const subjectPalette = [
  '#4F46E5', '#0891B2', '#7C3AED', '#DB2777', '#EA580C', '#059669',
  '#2563EB', '#0D9488', '#CA8A04', '#9333EA', '#64748B', '#DC2626',
];

export const radius = 16;

export const statusInfo: Record<Status, { label: string; icon: 'checkmark' | 'close' | 'remove'; color: string; soft: string }> = {
  present: { label: 'Present', icon: 'checkmark', color: colors.green, soft: colors.greenSoft },
  absent: { label: 'Absent', icon: 'close', color: colors.red, soft: colors.redSoft },
  cancelled: { label: 'No class', icon: 'remove', color: colors.gray, soft: colors.graySoft },
};

export const healthColor: Record<Health, string> = {
  none: colors.faint,
  safe: colors.green,
  edge: colors.amber,
  low: colors.red,
};

export const shadow = {
  shadowColor: '#1F2937',
  shadowOpacity: 0.06,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
};
