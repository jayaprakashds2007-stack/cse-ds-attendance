import { formatLong } from './dates';
import { advice, computeStats, fmtPercent, percent, unitLabel } from './stats';
import type { AppData } from './types';

/** Plain-text attendance summary to share on WhatsApp or with the class rep / tutor. */
export function buildReportText(data: AppData, today: string): string {
  const { studentName, rollNo, className, target, countMode } = data.settings;
  const stats = computeStats(data);
  const lines: string[] = [];
  lines.push(`Attendance report: ${studentName}`);
  lines.push(`Roll No: ${rollNo}`);
  if (className) lines.push(className);
  lines.push(`As of ${formatLong(today)}`);
  lines.push('');
  const o = stats.overall;
  lines.push(`Overall: ${fmtPercent(percent(o))} (${o.attended}/${o.total} ${unitLabel(countMode, o.total)})`);
  lines.push(advice(o, target, countMode).text);
  lines.push('');
  for (const s of data.subjects) {
    const t = stats.bySubject[s.id];
    const tag = s.tracked ? '' : ' (not counted)';
    lines.push(`${s.short} · ${s.name}: ${fmtPercent(percent(t))} (${t.attended}/${t.total})${tag}`);
  }
  return lines.join('\n');
}
