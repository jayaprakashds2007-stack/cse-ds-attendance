import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CalendarModal } from '../../components/CalendarModal';
import { ClassCard, StatusButtons } from '../../components/ClassCard';
import { dayDotColor, HOLIDAY_COLOR } from '../../components/dayColor';
import { useDialog } from '../../components/Dialog';
import { ProgressRing } from '../../components/ProgressRing';
import { Sheet } from '../../components/Sheet';
import { Button, Card, Chip, ListRow, Muted, Stepper, SubjectBadge } from '../../components/ui';
import { EVENT_TONE } from '../../components/eventTone';
import { WeekStrip } from '../../components/WeekStrip';
import { LUNCH_AFTER_INDEX, LUNCH_LABEL } from '../../data/defaults';
import {
  addExtra,
  clearDay,
  markAllPresent,
  removeExtra,
  setExtraStatus,
  setFollow,
  setHoliday,
  setMark,
} from '../../lib/actions';
import { addDays, DAY_LONG, DAY_SHORT, fmtRange, formatLong, isValidKey, relativeLabel, todayKey, weekdayOf } from '../../lib/dates';
import { firstName } from '../../lib/profile';
import { eventsOn, totalWorkingDays } from '../../lib/calendar';
import { basePlan, dayItems, dayOrderLabel, effectiveWeekday, pendingDays, subjectMap, type DayItem } from '../../lib/schedule';
import { useStore } from '../../lib/store';
import { advice, computeStats, fmtPercent, percent, unitLabel } from '../../lib/stats';
import type { Status } from '../../lib/types';
import { colors, healthColor } from '../../theme';

type SheetName = 'more' | 'follow' | 'extra' | null;


/** iOS can't show a dialog while a sheet is still animating closed. */
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function TodayScreen() {
  const { data, update } = useStore();
  const { confirm } = useDialog();
  const params = useLocalSearchParams<{ date?: string }>();
  const [today, setToday] = useState(todayKey);
  const [sel, setSel] = useState(() => (isValidKey(params.date) ? params.date : todayKey()));
  const [calOpen, setCalOpen] = useState(false);
  const [sheet, setSheet] = useState<SheetName>(null);

  useFocusEffect(useCallback(() => setToday(todayKey()), []));
  useEffect(() => {
    if (isValidKey(params.date)) setSel(params.date);
  }, [params.date]);

  const subjects = useMemo(() => subjectMap(data), [data]);
  const items = useMemo(() => dayItems(data, sel), [data, sel]);
  const stats = useMemo(() => computeStats(data), [data]);
  const pending = useMemo(() => pendingDays(data, today), [data, today]);
  const dot = useCallback((k: string) => dayDotColor(data, k, today, subjects), [data, today, subjects]);

  const rec = data.records[sel];
  const { target, countMode, studentName, rollNo, className } = data.settings;
  const overallPct = percent(stats.overall);
  const overallAdvice = advice(stats.overall, target, countMode);
  const ringColor = healthColor[overallAdvice.health];
  const otherPending = pending.filter((k) => k !== sel);
  const unmarkedSlots = items.filter((i) => i.kind === 'slot' && !i.status).length;
  const markedCount = items.filter((i) => i.status).length;
  const hasMarks = !!rec && (Object.keys(rec.marks).length > 0 || rec.extras.length > 0);

  const onStatus = (item: DayItem, status: Status) => {
    if (item.kind === 'extra' && item.extraId) {
      const extraId = item.extraId;
      update((d) => setExtraStatus(d, sel, extraId, status));
      return;
    }
    if (!item.markKey) return;
    const markKey = item.markKey;
    const next = item.status === status ? null : { subjectId: item.subjectId, hours: item.hours, status };
    update((d) => setMark(d, sel, markKey, next));
  };

  const closeSheet = async () => {
    if (!sheet) return;
    setSheet(null);
    await wait(Platform.OS === 'ios' ? 450 : 50);
  };

  const markHoliday = async () => {
    await closeSheet();
    if (hasMarks) {
      const ok = await confirm({
        title: 'Mark as holiday?',
        message: 'Attendance already marked for this day will be cleared.',
        confirmText: 'Mark holiday',
        destructive: true,
      });
      if (!ok) return;
    }
    update((d) => setHoliday(d, sel, true));
  };

  const chooseFollow = async (weekday: number | undefined) => {
    await closeSheet();
    if (rec && Object.keys(rec.marks).length > 0) {
      const ok = await confirm({
        title: 'Change timetable for this day?',
        message: 'Marks already entered for this day will be cleared.',
        confirmText: 'Change',
      });
      if (!ok) return;
    }
    update((d) => setFollow(d, sel, weekday));
  };

  const clearThisDay = async () => {
    await closeSheet();
    const ok = await confirm({
      title: 'Clear this day?',
      message: `Removes all marks, extra classes and holiday status for ${formatLong(sel)}.`,
      confirmText: 'Clear',
      destructive: true,
    });
    if (ok) update((d) => clearDay(d, sel));
  };

  const removeExtraClass = async (item: DayItem) => {
    if (!item.extraId) return;
    const extraId = item.extraId;
    const ok = await confirm({ title: 'Remove extra class?', confirmText: 'Remove', destructive: true });
    if (ok) update((d) => removeExtra(d, sel, extraId));
  };

  const weekday = effectiveWeekday(data, sel);
  const plan = basePlan(data, sel);
  const events = data.settings.useCalendar ? eventsOn(sel) : [];
  const rel = relativeLabel(sel, today);

  // Insert a lunch divider between the morning and afternoon blocks.
  let lunchShown = false;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Image source={require('../../../assets/logo.png')} style={styles.headerLogo} resizeMode="contain" accessibilityLabel="University emblem" />
          <View style={{ flex: 1 }}>
            <Text style={styles.hello} numberOfLines={1}>
              Hi, {firstName(studentName) || 'there'}
            </Text>
            <Muted>
              Roll No {rollNo}
              {className ? ` · ${className}` : ''}
            </Muted>
          </View>
        </View>

        <Pressable onPress={() => router.navigate('/report')}>
          <Card style={styles.overall}>
            <ProgressRing size={84} stroke={9} value={overallPct} color={ringColor}>
              <Text style={[styles.ringText, { color: ringColor }]}>{fmtPercent(overallPct)}</Text>
            </ProgressRing>
            <View style={{ flex: 1 }}>
              <Text style={styles.overallTitle}>Overall attendance</Text>
              <Text style={styles.overallSub}>
                {stats.overall.attended} of {stats.overall.total} {unitLabel(countMode, stats.overall.total)} · target {target}%
              </Text>
              <Text style={[styles.advice, { color: ringColor }]}>{overallAdvice.text}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.faint} />
          </Card>
        </Pressable>

        <View style={styles.dateRow}>
          <Pressable onPress={() => setSel(addDays(sel, -1))} style={styles.iconBtn} accessibilityLabel="Previous day">
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </Pressable>
          <Pressable onPress={() => setCalOpen(true)} style={styles.dateCenter} accessibilityLabel="Pick a date">
            <Text style={styles.dateTitle}>{rel ?? DAY_LONG[weekdayOf(sel)]}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={styles.dateSub}>{formatLong(sel)}</Text>
              <Ionicons name="calendar-outline" size={14} color={colors.muted} />
            </View>
            {plan.dayNumber ? (
              <Text style={styles.dayNumber}>
                Working day {plan.dayNumber} of {totalWorkingDays()}
              </Text>
            ) : null}
          </Pressable>
          <Pressable onPress={() => setSel(addDays(sel, 1))} style={styles.iconBtn} accessibilityLabel="Next day">
            <Ionicons name="chevron-forward" size={20} color={colors.text} />
          </Pressable>
        </View>

        <WeekStrip selected={sel} onSelect={setSel} dotColor={dot} />

        {sel !== today ? (
          <Pressable onPress={() => setSel(today)} style={styles.backToday}>
            <Ionicons name="return-down-back" size={14} color={colors.primary} />
            <Text style={styles.backTodayText}>Back to today</Text>
          </Pressable>
        ) : null}

        {otherPending.length > 0 ? (
          <Pressable onPress={() => setSel(otherPending[0])} style={styles.pending}>
            <Ionicons name="alert-circle" size={20} color={colors.amber} />
            <Text style={styles.pendingText}>
              {otherPending.length} past {otherPending.length === 1 ? 'day has' : 'days have'} unmarked classes
            </Text>
            <Text style={styles.pendingLink}>Mark now</Text>
          </Pressable>
        ) : null}

        {events.map((ev) => {
          const tone = EVENT_TONE[ev.kind];
          return (
            <View key={ev.title} style={[styles.event, { backgroundColor: tone.bg }]}>
              <Ionicons name={tone.icon} size={18} color={tone.fg} />
              <Text style={[styles.eventText, { color: tone.fg }]}>{ev.title}</Text>
            </View>
          );
        })}

        {rec?.follow === undefined && !rec?.off && plan.working && plan.dayOrder ? (
          <View style={styles.followBanner}>
            <Ionicons name="swap-horizontal" size={18} color={colors.primary} />
            <Text style={styles.followText}>{dayOrderLabel(plan.weekday)} · as per academic calendar</Text>
          </View>
        ) : null}

        {rec?.follow !== undefined && !rec.off ? (
          <View style={styles.followBanner}>
            <Ionicons name="swap-horizontal" size={18} color={colors.primary} />
            <Text style={styles.followText}>Following {DAY_LONG[rec.follow]}'s timetable</Text>
            <Pressable onPress={() => chooseFollow(undefined)} hitSlop={8}>
              <Text style={styles.pendingLink}>Reset</Text>
            </Pressable>
          </View>
        ) : null}

        {rec?.off ? (
          <Card style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: HOLIDAY_COLOR + '40' }]}>
              <Ionicons name="sunny" size={30} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>Holiday</Text>
            <Muted style={{ textAlign: 'center' }}>Nothing on this day counts toward your attendance.</Muted>
            <Button label="Undo holiday" variant="soft" icon="arrow-undo" onPress={() => update((d) => setHoliday(d, sel, false))} style={{ marginTop: 14 }} />
          </Card>
        ) : items.length === 0 ? (
          <Card style={styles.empty}>
            <View style={[styles.emptyIcon, !plan.working && { backgroundColor: HOLIDAY_COLOR + '40' }]}>
              <Ionicons name={plan.working ? 'cafe' : 'sunny'} size={28} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>{plan.working ? `No classes on ${DAY_LONG[weekday]}` : plan.reason}</Text>
            <Muted style={{ textAlign: 'center' }}>
              {plan.working
                ? 'Working day? Follow another day\'s timetable or add an extra class.'
                : 'No classes as per the academic calendar. If classes were held, follow a day\'s timetable or add an extra class.'}
            </Muted>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              <Button label="Follow a day" icon="swap-horizontal" variant="soft" small onPress={() => setSheet('follow')} />
              <Button label="Extra class" icon="add" variant="soft" small onPress={() => setSheet('extra')} />
            </View>
          </Card>
        ) : (
          <>
            <View style={styles.actions}>
              <Button
                label="All present"
                icon="checkmark-done"
                small
                onPress={() => update((d) => markAllPresent(d, sel))}
                disabled={unmarkedSlots === 0}
                style={{ flex: 1 }}
              />
              <Button label="Holiday" icon="sunny-outline" variant="outline" small onPress={markHoliday} />
              <Pressable onPress={() => setSheet('more')} style={styles.moreBtn} accessibilityLabel="More options">
                <Ionicons name="ellipsis-horizontal" size={20} color={colors.text} />
              </Pressable>
            </View>
            <Muted style={{ marginBottom: 10 }}>
              {markedCount} of {items.length} marked · tap again to undo
            </Muted>
            {items.map((item) => {
              const showLunch =
                !lunchShown && item.slot !== undefined && item.slot.start > LUNCH_AFTER_INDEX && items.some((i) => i.slot && i.slot.start <= LUNCH_AFTER_INDEX);
              if (showLunch) lunchShown = true;
              return (
                <Fragment key={item.key}>
                  {showLunch ? (
                    <View style={styles.lunch}>
                      <View style={styles.lunchLine} />
                      <Text style={styles.lunchText}>Lunch · {fmtRange(LUNCH_LABEL.start, LUNCH_LABEL.end)}</Text>
                      <View style={styles.lunchLine} />
                    </View>
                  ) : null}
                  <ClassCard
                    item={item}
                    subject={subjects[item.subjectId]}
                    periods={data.periods}
                    countMode={countMode}
                    onStatus={(s) => onStatus(item, s)}
                    onRemove={item.kind === 'extra' ? () => removeExtraClass(item) : undefined}
                  />
                </Fragment>
              );
            })}
            <Button label="Add extra class" icon="add" variant="ghost" onPress={() => setSheet('extra')} />
          </>
        )}
      </ScrollView>

      <CalendarModal visible={calOpen} value={sel} onSelect={setSel} onClose={() => setCalOpen(false)} dotColor={dot} />

      <Sheet visible={sheet === 'more'} onClose={() => setSheet(null)} title={formatLong(sel)}>
        <ListRow icon="swap-horizontal" title="Follow another day's timetable" subtitle="For working Saturdays or day-order changes" onPress={() => setSheet('follow')} />
        <ListRow icon="add-circle-outline" title="Add extra class" subtitle="Special or makeup class" onPress={() => setSheet('extra')} />
        <ListRow icon="sunny-outline" title="Mark as holiday" onPress={markHoliday} />
        <ListRow icon="trash-outline" title="Clear this day" danger onPress={clearThisDay} last />
      </Sheet>

      <Sheet visible={sheet === 'follow'} onClose={() => setSheet(null)} title="Use timetable of">
        <Muted style={{ marginBottom: 12 }}>
          {formatLong(sel)} will show that day's classes. Useful when college runs another day's order.
        </Muted>
        <View style={styles.chipWrap}>
          {[1, 2, 3, 4, 5, 6].map((wd) => (
            <Chip
              key={wd}
              label={DAY_LONG[wd]}
              selected={weekday === wd}
              onPress={() => chooseFollow(wd)}
            />
          ))}
        </View>
        {rec?.follow !== undefined ? (
          <Button
            label={`Use ${DAY_SHORT[weekdayOf(sel)]}'s own timetable`}
            variant="outline"
            onPress={() => chooseFollow(undefined)}
            style={{ marginTop: 16 }}
          />
        ) : null}
      </Sheet>

      <ExtraClassSheet
        visible={sheet === 'extra'}
        onClose={() => setSheet(null)}
        onAdd={(subjectId, hours, status) => {
          setSheet(null);
          update((d) => addExtra(d, sel, { subjectId, hours, status }));
        }}
      />
    </SafeAreaView>
  );
}

function ExtraClassSheet({
  visible,
  onClose,
  onAdd,
}: {
  visible: boolean;
  onClose: () => void;
  onAdd: (subjectId: string, hours: number, status: Status) => void;
}) {
  const { data } = useStore();
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [hours, setHours] = useState(1);
  const [status, setStatus] = useState<Status>('present');
  useEffect(() => {
    if (visible) {
      setSubjectId(null);
      setHours(1);
      setStatus('present');
    }
  }, [visible]);

  return (
    <Sheet visible={visible} onClose={onClose} title="Add extra class">
      <Text style={styles.label}>Subject</Text>
      <View style={styles.subjectGrid}>
        {data.subjects.map((s) => {
          const active = subjectId === s.id;
          return (
            <Pressable
              key={s.id}
              onPress={() => setSubjectId(s.id)}
              style={[styles.subjectOption, active && { borderColor: s.color, backgroundColor: s.color + '14' }]}
            >
              <SubjectBadge short={s.short} color={s.color} size={30} />
              <Text style={styles.subjectOptionText} numberOfLines={1}>
                {s.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.label}>Length</Text>
      <Stepper value={hours} onChange={setHours} min={1} max={4} format={(n) => `${n} ${unitLabel('hours', n)}`} />
      <Text style={styles.label}>Status</Text>
      <StatusButtons value={status} onChange={setStatus} />
      <Button
        label="Add class"
        icon="add"
        disabled={!subjectId}
        onPress={() => subjectId && onAdd(subjectId, hours, status)}
        style={{ marginTop: 20 }}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  headerLogo: { width: 52, height: 44 },
  hello: { fontSize: 24, fontWeight: '800', color: colors.text },
  overall: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  ringText: { fontSize: 17, fontWeight: '800' },
  overallTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  overallSub: { fontSize: 13, color: colors.muted, marginTop: 2 },
  advice: { fontSize: 13, fontWeight: '700', marginTop: 6 },
  dateRow: { flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 12 },
  iconBtn: { padding: 10, borderRadius: 12, backgroundColor: colors.card },
  dateCenter: { flex: 1, alignItems: 'center' },
  dateTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  dateSub: { fontSize: 13, color: colors.muted },
  dayNumber: { fontSize: 12, color: colors.primary, fontWeight: '700', marginTop: 2 },
  event: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, padding: 12, marginTop: 14 },
  eventText: { flex: 1, fontWeight: '700', fontSize: 14 },
  backToday: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'center', marginTop: 10, padding: 4 },
  backTodayText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  pending: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.amberSoft,
    borderRadius: 14,
    padding: 12,
    marginTop: 14,
  },
  pendingText: { flex: 1, color: '#92400E', fontWeight: '600', fontSize: 13 },
  pendingLink: { color: colors.primary, fontWeight: '800', fontSize: 13 },
  followBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primarySoft,
    borderRadius: 14,
    padding: 12,
    marginTop: 14,
  },
  followText: { flex: 1, color: colors.primaryDark, fontWeight: '600', fontSize: 13 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 16, marginBottom: 8, alignItems: 'center' },
  moreBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  lunch: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 8 },
  lunchLine: { flex: 1, height: 1, backgroundColor: colors.border },
  lunchText: { fontSize: 12, color: colors.faint, fontWeight: '600' },
  empty: { alignItems: 'center', marginTop: 16, paddingVertical: 28 },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, marginTop: 16, marginBottom: 8 },
  subjectGrid: { gap: 8 },
  subjectOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  subjectOptionText: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
});
