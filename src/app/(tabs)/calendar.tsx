import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EVENT_TONE } from '../../components/eventTone';
import { Card, Chip, Muted, ProgressBar, SectionTitle } from '../../components/ui';
import { CALENDAR_TITLE, EVENTS, SEMESTER_END, SEMESTER_START, type CalendarEvent } from '../../data/academicCalendar';
import { calendarDay, nextEvent, totalWorkingDays, workingDaysFrom } from '../../lib/calendar';
import { DAY_SHORT, formatLong, fromKey, MONTH_LONG, todayKey } from '../../lib/dates';
import { colors } from '../../theme';

const daysBetween = (a: string, b: string) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86400000);

export default function CalendarScreen() {
  const [today, setToday] = useState(todayKey);
  const [showAll, setShowAll] = useState(false);
  useFocusEffect(useCallback(() => setToday(todayKey()), []));

  const total = totalWorkingDays();
  const c = calendarDay(today);
  const done = c.kind === 'working' ? c.dayNumber - 1 : total - workingDaysFrom(today);
  const left = workingDaysFrom(today);
  const nextExam = nextEvent(today, ['exam']);
  const nextHoliday = nextEvent(today, ['holiday']);

  const groups = useMemo(() => {
    const list = showAll ? EVENTS : EVENTS.filter((e) => e.date >= today);
    const out: { month: string; items: CalendarEvent[] }[] = [];
    for (const ev of list) {
      const d = fromKey(ev.date);
      const month = `${MONTH_LONG[d.getMonth()]} ${d.getFullYear()}`;
      const last = out[out.length - 1];
      if (last && last.month === month) last.items.push(ev);
      else out.push({ month, items: [ev] });
    }
    return out;
  }, [showAll, today]);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Calendar</Text>
        <Muted>{CALENDAR_TITLE}</Muted>

        <Card style={{ marginTop: 14 }}>
          <View style={styles.progressTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.big}>
                {c.kind === 'working' ? `Day ${c.dayNumber}` : today < SEMESTER_START ? 'Not started' : today > SEMESTER_END ? 'Completed' : 'No classes today'}
              </Text>
              <Muted>
                Even semester · {formatLong(SEMESTER_START)} – {formatLong(SEMESTER_END)}
              </Muted>
            </View>
            <View style={styles.leftBox}>
              <Text style={styles.leftNum}>{left}</Text>
              <Text style={styles.leftLabel}>days left</Text>
            </View>
          </View>
          <View style={{ marginTop: 12 }}>
            <ProgressBar value={(Math.max(0, done) / total) * 100} color={colors.primary} />
          </View>
          <Muted style={{ marginTop: 6 }}>
            {Math.max(0, done)} of {total} working days completed
          </Muted>
          {nextExam || nextHoliday ? <View style={styles.divider} /> : null}
          {nextExam ? <Upcoming ev={nextExam} today={today} /> : null}
          {nextHoliday ? <Upcoming ev={nextHoliday} today={today} /> : null}
        </Card>

        <SectionTitle
          right={
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Chip label="Upcoming" selected={!showAll} onPress={() => setShowAll(false)} />
              <Chip label="All" selected={showAll} onPress={() => setShowAll(true)} />
            </View>
          }
        >
          Events
        </SectionTitle>

        {groups.length === 0 ? <Muted>No more events this academic year.</Muted> : null}
        {groups.map((g) => (
          <View key={g.month} style={{ marginBottom: 6 }}>
            <Text style={styles.month}>{g.month}</Text>
            <Card style={{ paddingVertical: 4 }}>
              {g.items.map((ev, i) => {
                const d = fromKey(ev.date);
                const tone = EVENT_TONE[ev.kind];
                const past = ev.date < today;
                return (
                  <Pressable
                    key={`${ev.date}-${i}`}
                    onPress={() => router.navigate({ pathname: '/', params: { date: ev.date } })}
                    style={[styles.row, i < g.items.length - 1 && styles.rowBorder, past && { opacity: 0.5 }]}
                  >
                    <View style={[styles.dateBox, ev.date === today && { backgroundColor: colors.primary }]}>
                      <Text style={[styles.dateNum, ev.date === today && { color: '#fff' }]}>{d.getDate()}</Text>
                      <Text style={[styles.dateDow, ev.date === today && { color: '#E0E7FF' }]}>{DAY_SHORT[d.getDay()]}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.evTitle}>{ev.title}</Text>
                      <View style={[styles.tag, { backgroundColor: tone.bg }]}>
                        <Ionicons name={tone.icon} size={11} color={tone.fg} />
                        <Text style={[styles.tagText, { color: tone.fg }]}>{tone.label}</Text>
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={colors.faint} />
                  </Pressable>
                );
              })}
            </Card>
          </View>
        ))}
        <Muted style={{ textAlign: 'center', marginTop: 12 }}>
          Saturdays and Sundays are holidays unless the calendar gives a day order.
        </Muted>
      </ScrollView>
    </SafeAreaView>
  );
}

function Upcoming({ ev, today }: { ev: CalendarEvent; today: string }) {
  const n = daysBetween(today, ev.date);
  const tone = EVENT_TONE[ev.kind];
  return (
    <Pressable onPress={() => router.navigate({ pathname: '/', params: { date: ev.date } })} style={styles.upcoming}>
      <Ionicons name={tone.icon} size={18} color={tone.fg} />
      <View style={{ flex: 1 }}>
        <Text style={styles.upTitle}>{ev.title}</Text>
        <Muted>{formatLong(ev.date)}</Muted>
      </View>
      <Text style={[styles.upIn, { color: tone.fg }]}>{n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `in ${n} days`}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  progressTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  big: { fontSize: 22, fontWeight: '800', color: colors.text },
  leftBox: { alignItems: 'center', backgroundColor: colors.primarySoft, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8 },
  leftNum: { fontSize: 22, fontWeight: '800', color: colors.primary },
  leftLabel: { fontSize: 11, fontWeight: '700', color: colors.primary },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: 12 },
  upcoming: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  upTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  upIn: { fontSize: 13, fontWeight: '800' },
  month: { fontSize: 13, fontWeight: '800', color: colors.muted, marginTop: 10, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  dateBox: { width: 46, alignItems: 'center', paddingVertical: 6, borderRadius: 12, backgroundColor: colors.graySoft },
  dateNum: { fontSize: 18, fontWeight: '800', color: colors.text },
  dateDow: { fontSize: 11, fontWeight: '700', color: colors.muted },
  evTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, marginTop: 4 },
  tagText: { fontSize: 11, fontWeight: '700' },
});
