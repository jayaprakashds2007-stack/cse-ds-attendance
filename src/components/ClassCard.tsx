import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fmtRange } from '../lib/dates';
import type { DayItem } from '../lib/schedule';
import { unitLabel } from '../lib/stats';
import type { CountMode, Period, Status, Subject } from '../lib/types';
import { colors, radius, shadow, statusInfo } from '../theme';
import { SubjectBadge } from './ui';

const ORDER: Status[] = ['present', 'absent', 'cancelled'];

export function StatusButtons({ value, onChange }: { value?: Status; onChange: (s: Status) => void }) {
  return (
    <View style={styles.statusRow}>
      {ORDER.map((s) => {
        const info = statusInfo[s];
        const active = value === s;
        return (
          <Pressable
            key={s}
            accessibilityRole="button"
            accessibilityLabel={info.label}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(s)}
            style={({ pressed }) => [
              styles.statusBtn,
              active ? { backgroundColor: info.color, borderColor: info.color } : null,
              pressed && { opacity: 0.75 },
            ]}
          >
            <Ionicons name={info.icon} size={16} color={active ? '#fff' : info.color} />
            <Text style={[styles.statusText, { color: active ? '#fff' : colors.text }]}>{info.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ClassCard({
  item,
  subject,
  periods,
  countMode,
  onStatus,
  onRemove,
}: {
  item: DayItem;
  subject?: Subject;
  periods: Period[];
  countMode: CountMode;
  onStatus: (s: Status) => void;
  onRemove?: () => void;
}) {
  const color = subject?.color ?? colors.gray;
  const time =
    item.slot && periods[item.slot.start]
      ? fmtRange(periods[item.slot.start].start, periods[Math.min(item.slot.start + item.slot.length, periods.length) - 1].end)
      : item.kind === 'extra'
        ? 'Extra class'
        : 'Removed from timetable';
  const units = countMode === 'hours' ? `${item.hours} ${unitLabel('hours', item.hours)}` : null;
  const edge = item.status ? statusInfo[item.status].color : colors.border;

  return (
    <View style={[styles.card, { borderLeftColor: edge }]}>
      <View style={styles.top}>
        <SubjectBadge short={subject?.short ?? '?'} color={color} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={2}>
            {subject?.name ?? 'Deleted subject'}
          </Text>
          <Text style={styles.meta}>
            {time}
            {units ? ` · ${units}` : ''}
          </Text>
          {subject?.faculty ? (
            <Text style={styles.meta} numberOfLines={1}>
              {subject.faculty}
              {subject.room ? ` · ${subject.room}` : ''}
            </Text>
          ) : null}
          {subject && !subject.tracked ? <Text style={styles.untracked}>Not counted in your %</Text> : null}
        </View>
        {onRemove ? (
          <Pressable onPress={onRemove} hitSlop={10} accessibilityLabel="Remove extra class">
            <Ionicons name="trash-outline" size={20} color={colors.faint} />
          </Pressable>
        ) : null}
      </View>
      <StatusButtons value={item.status} onChange={onStatus} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius,
    padding: 14,
    borderLeftWidth: 4,
    marginBottom: 10,
    ...shadow,
  },
  top: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  untracked: { fontSize: 12, color: colors.amber, marginTop: 4, fontWeight: '600' },
  statusRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  statusBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  statusText: { fontSize: 13, fontWeight: '700' },
});
