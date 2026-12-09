import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDialog } from '../../components/Dialog';
import { Sheet } from '../../components/Sheet';
import { Button, Card, Chip, ListRow, Muted, SectionTitle, Stepper, SubjectBadge } from '../../components/ui';
import { LUNCH_AFTER_INDEX, LUNCH_LABEL } from '../../data/defaults';
import { deleteSlot, uid, upsertSlot } from '../../lib/actions';
import { DAY_LONG, DAY_SHORT, fmtRange, fmtTime } from '../../lib/dates';
import { freeRun, slotsForWeekday, subjectMap } from '../../lib/schedule';
import { useStore } from '../../lib/store';
import { unitLabel } from '../../lib/stats';
import type { Slot } from '../../lib/types';
import { colors, radius, shadow } from '../../theme';

const DAYS = [1, 2, 3, 4, 5, 6];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function TimetableScreen() {
  const { data, update } = useStore();
  const { confirm } = useDialog();
  const [day, setDay] = useState(() => {
    const wd = new Date().getDay();
    return wd === 0 ? 1 : wd;
  });
  const [editing, setEditing] = useState<{ start: number; slot?: Slot } | null>(null);

  const subjects = useMemo(() => subjectMap(data), [data]);
  const slots = useMemo(() => slotsForWeekday(data, day), [data, day]);
  const periods = data.periods;
  const weeklyHours = slots.reduce((n, s) => n + s.length, 0);

  const rows: ReactNode[] = [];
  const covered = new Set<number>();
  for (const s of slots) for (let p = s.start + 1; p < s.start + s.length; p++) covered.add(p);
  for (let p = 0; p < periods.length; p++) {
    if (p === LUNCH_AFTER_INDEX + 1 && !covered.has(p)) {
      rows.push(
        <View key="lunch" style={styles.lunch}>
          <Ionicons name="restaurant-outline" size={14} color={colors.faint} />
          <Text style={styles.lunchText}>Lunch · {fmtRange(LUNCH_LABEL.start, LUNCH_LABEL.end)}</Text>
        </View>,
      );
    }
    if (covered.has(p)) continue;
    const slot = slots.find((s) => s.start === p);
    const startTime = periods[p].start;
    if (slot) {
      const sub = subjects[slot.subjectId];
      const end = periods[Math.min(slot.start + slot.length, periods.length) - 1].end;
      rows.push(
        <Pressable key={slot.id} onPress={() => setEditing({ start: p, slot })}>
          {({ pressed }) => (
            <View style={[styles.slot, { borderLeftColor: sub?.color ?? colors.gray }, pressed && { opacity: 0.7 }]}>
              <View style={styles.timeCol}>
                <Text style={styles.time}>{fmtTime(startTime).replace(/ (AM|PM)/, '')}</Text>
                <Text style={styles.timeEnd}>{fmtTime(end)}</Text>
              </View>
              <SubjectBadge short={sub?.short ?? '?'} color={sub?.color ?? colors.gray} size={36} />
              <View style={{ flex: 1 }}>
                <Text style={styles.slotName} numberOfLines={1}>
                  {sub?.name ?? 'Unknown subject'}
                </Text>
                <Muted>
                  {slot.length} {unitLabel('hours', slot.length)}
                  {sub?.room ? ` · ${sub.room}` : ''}
                </Muted>
              </View>
              <Ionicons name="create-outline" size={18} color={colors.faint} />
            </View>
          )}
        </Pressable>,
      );
    } else {
      rows.push(
        <Pressable key={`free-${p}`} onPress={() => setEditing({ start: p })}>
          <View style={styles.free}>
            <View style={styles.timeCol}>
              <Text style={[styles.time, { color: colors.faint }]}>{fmtTime(startTime).replace(/ (AM|PM)/, '')}</Text>
              <Text style={styles.timeEnd}>{fmtTime(periods[p].end)}</Text>
            </View>
            <Text style={styles.freeText}>Free period</Text>
            <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
          </View>
        </Pressable>,
      );
    }
  }

  const removeSlot = async (slot: Slot) => {
    setEditing(null);
    await wait(Platform.OS === 'ios' ? 450 : 50);
    const ok = await confirm({
      title: 'Remove this class?',
      message: 'Past attendance for it stays in your report.',
      confirmText: 'Remove',
      destructive: true,
    });
    if (ok) update((d) => deleteSlot(d, slot.id));
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Timetable</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.days}>
          {DAYS.map((d) => (
            <Chip key={d} label={DAY_SHORT[d]} selected={d === day} onPress={() => setDay(d)} />
          ))}
        </ScrollView>
        <Muted style={{ marginBottom: 12 }}>
          {DAY_LONG[day]} · {weeklyHours} {unitLabel('hours', weeklyHours)} of class · tap a period to change it
        </Muted>
        {rows}

        <SectionTitle
          right={
            <Pressable onPress={() => router.push('/subject-edit')} hitSlop={8} style={styles.addLink}>
              <Ionicons name="add" size={16} color={colors.primary} />
              <Text style={styles.addLinkText}>Add</Text>
            </Pressable>
          }
        >
          Subjects
        </SectionTitle>
        <Card style={{ paddingVertical: 4 }}>
          {data.subjects.map((s, i) => (
            <Pressable key={s.id} onPress={() => router.push({ pathname: '/subject-edit', params: { id: s.id } })}>
              <View style={[styles.subRow, i < data.subjects.length - 1 && styles.subBorder]}>
                <SubjectBadge short={s.short} color={s.color} size={34} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.subName} numberOfLines={1}>
                    {s.name}
                  </Text>
                  <Muted>
                    {[s.code, s.faculty].filter(Boolean).join(' · ')}
                    {!s.tracked ? ' · not counted' : ''}
                  </Muted>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.faint} />
              </View>
            </Pressable>
          ))}
        </Card>

        <SectionTitle>Bell timings</SectionTitle>
        <Card style={{ paddingVertical: 4 }}>
          {periods.map((p, i) => (
            <ListRow key={i} title={`Period ${i + 1}`} subtitle={fmtRange(p.start, p.end)} last={i === periods.length - 1} />
          ))}
        </Card>
      </ScrollView>

      <SlotEditor
        visible={!!editing}
        day={day}
        start={editing?.start ?? 0}
        slot={editing?.slot}
        onClose={() => setEditing(null)}
        onSave={(slot) => {
          setEditing(null);
          update((d) => upsertSlot(d, slot));
        }}
        onDelete={editing?.slot ? () => removeSlot(editing.slot as Slot) : undefined}
      />
    </SafeAreaView>
  );
}

function SlotEditor({
  visible,
  day,
  start,
  slot,
  onClose,
  onSave,
  onDelete,
}: {
  visible: boolean;
  day: number;
  start: number;
  slot?: Slot;
  onClose: () => void;
  onSave: (s: Slot) => void;
  onDelete?: () => void;
}) {
  const { data } = useStore();
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [length, setLength] = useState(1);
  const maxLen = Math.max(1, freeRun(data, day, start, slot?.id));

  useEffect(() => {
    if (visible) {
      setSubjectId(slot?.subjectId ?? null);
      setLength(slot?.length ?? 1);
    }
  }, [visible, slot]);

  const p = data.periods[start];
  const endP = data.periods[Math.min(start + length, data.periods.length) - 1];

  return (
    <Sheet visible={visible} onClose={onClose} title={`${DAY_LONG[day]} · Period ${start + 1}`}>
      {p && endP ? <Muted style={{ marginBottom: 12 }}>{fmtRange(p.start, endP.end)}</Muted> : null}
      <View style={{ gap: 8 }}>
        {data.subjects.map((s) => {
          const active = subjectId === s.id;
          return (
            <Pressable
              key={s.id}
              onPress={() => setSubjectId(s.id)}
              style={[styles.option, active && { borderColor: s.color, backgroundColor: s.color + '14' }]}
            >
              <SubjectBadge short={s.short} color={s.color} size={30} />
              <Text style={styles.optionText} numberOfLines={1}>
                {s.name}
              </Text>
              {active ? <Ionicons name="checkmark-circle" size={20} color={s.color} /> : null}
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.label}>Length</Text>
      <Stepper
        value={Math.min(length, maxLen)}
        onChange={setLength}
        min={1}
        max={maxLen}
        format={(n) => `${n} ${n === 1 ? 'period' : 'periods'}`}
      />
      <Button
        label={slot ? 'Save' : 'Add to timetable'}
        icon="checkmark"
        disabled={!subjectId}
        onPress={() =>
          subjectId &&
          onSave({ id: slot?.id ?? `${day}-${uid()}`, day, start, length: Math.min(length, maxLen), subjectId })
        }
        style={{ marginTop: 20 }}
      />
      {onDelete ? (
        <Button label="Remove from timetable" icon="trash-outline" variant="danger" onPress={onDelete} style={{ marginTop: 10 }} />
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text, marginBottom: 14 },
  days: { gap: 8, marginBottom: 12 },
  slot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 4,
    ...shadow,
  },
  free: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radius,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
  },
  freeText: { flex: 1, color: colors.faint, fontWeight: '600' },
  timeCol: { width: 64 },
  time: { fontSize: 16, fontWeight: '800', color: colors.text },
  timeEnd: { fontSize: 11, color: colors.muted, marginTop: 1 },
  slotName: { fontSize: 15, fontWeight: '700', color: colors.text },
  lunch: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8 },
  lunchText: { fontSize: 12, fontWeight: '600', color: colors.faint },
  addLink: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  addLinkText: { color: colors.primary, fontWeight: '700' },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  subBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  subName: { fontSize: 15, fontWeight: '700', color: colors.text },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  optionText: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, marginTop: 16, marginBottom: 8 },
});
