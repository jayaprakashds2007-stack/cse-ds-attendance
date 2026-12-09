import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { ProgressRing } from '../../components/ProgressRing';
import { Card, ListRow, Muted, SectionTitle, SubjectBadge } from '../../components/ui';
import { upsertSubject } from '../../lib/actions';
import { DAY_LONG, fmtRange, formatLong } from '../../lib/dates';
import { useStore } from '../../lib/store';
import { advice, computeStats, fmtPercent, percent, subjectHistory, unitLabel } from '../../lib/stats';
import { colors, healthColor, statusInfo } from '../../theme';

export default function SubjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, update } = useStore();
  const subject = data.subjects.find((s) => s.id === id);
  const stats = useMemo(() => computeStats(data), [data]);
  const history = useMemo(() => (subject ? subjectHistory(data, subject.id) : []), [data, subject]);

  if (!subject) {
    return (
      <View style={styles.missing}>
        <Stack.Screen options={{ title: 'Subject' }} />
        <Muted>This subject was deleted.</Muted>
      </View>
    );
  }

  const { target, countMode } = data.settings;
  const tally = stats.bySubject[subject.id];
  const p = percent(tally);
  const a = advice(tally, target, countMode);
  const color = healthColor[a.health];
  const slots = data.slots
    .filter((s) => s.subjectId === subject.id)
    .sort((x, y) => x.day - y.day || x.start - y.start);

  return (
    <>
      <Stack.Screen
        options={{
          title: subject.short,
          headerRight: () => (
            <Pressable
              onPress={() => router.push({ pathname: '/subject-edit', params: { id: subject.id } })}
              hitSlop={10}
            >
              <Text style={styles.edit}>Edit</Text>
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={styles.hero}>
          <ProgressRing size={110} stroke={11} value={p} color={color}>
            <Text style={[styles.pct, { color }]}>{fmtPercent(p)}</Text>
          </ProgressRing>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{subject.name}</Text>
            <Muted>
              {subject.code} · {subject.category}
            </Muted>
            <Text style={[styles.advice, { color }]}>{a.text}</Text>
          </View>
        </Card>

        <View style={styles.tiles}>
          <Tile label="Attended" value={tally.attended} color={colors.green} />
          <Tile label="Missed" value={tally.absent} color={colors.red} />
          <Tile label="Not held" value={tally.cancelled} color={colors.gray} />
        </View>

        <SectionTitle>Details</SectionTitle>
        <Card style={{ paddingVertical: 4 }}>
          <ListRow icon="person-outline" title={subject.faculty || '—'} subtitle="Faculty" />
          <ListRow icon="location-outline" title={subject.room || '—'} subtitle="Room" />
          <ListRow
            icon="stats-chart-outline"
            title="Count in overall %"
            subtitle={subject.tracked ? 'Included in your overall attendance' : 'Tracked separately only'}
            right={
              <Switch
                value={subject.tracked}
                onValueChange={(v) => update((d) => upsertSubject(d, { ...subject, tracked: v }))}
                trackColor={{ true: colors.primary, false: colors.border }}
              />
            }
            last
          />
        </Card>

        <SectionTitle>Weekly schedule</SectionTitle>
        <Card style={{ paddingVertical: 4 }}>
          {slots.length === 0 ? (
            <Muted style={{ paddingVertical: 12 }}>Not in the timetable.</Muted>
          ) : (
            slots.map((s, i) => {
              const startP = data.periods[s.start];
              const endP = data.periods[Math.min(s.start + s.length, data.periods.length) - 1];
              return (
                <ListRow
                  key={s.id}
                  icon="time-outline"
                  title={DAY_LONG[s.day]}
                  subtitle={`${startP && endP ? fmtRange(startP.start, endP.end) : ''} · ${s.length} ${unitLabel('hours', s.length)}`}
                  last={i === slots.length - 1}
                />
              );
            })
          )}
        </Card>

        <SectionTitle>History</SectionTitle>
        <Card style={{ paddingVertical: 4 }}>
          {history.length === 0 ? (
            <Muted style={{ paddingVertical: 12 }}>Nothing marked yet.</Muted>
          ) : (
            history.map((h, i) => {
              const info = statusInfo[h.status];
              return (
                <Pressable
                  key={`${h.key}-${i}`}
                  onPress={() => router.navigate({ pathname: '/', params: { date: h.key } })}
                  style={[styles.histRow, i < history.length - 1 && styles.histBorder]}
                >
                  <SubjectBadge short={info.label[0]} color={info.color} size={30} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.histDate}>{formatLong(h.key)}</Text>
                    <Muted>
                      {h.hours} {unitLabel('hours', h.hours)}
                      {h.extra ? ' · extra class' : ''}
                    </Muted>
                  </View>
                  <Text style={[styles.histStatus, { color: info.color }]}>{info.label}</Text>
                </Pressable>
              );
            })
          )}
        </Card>
      </ScrollView>
    </>
  );
}

function Tile({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.tile}>
      <Text style={[styles.tileValue, { color }]}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  edit: { color: colors.primary, fontWeight: '700', fontSize: 16 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  pct: { fontSize: 22, fontWeight: '800' },
  name: { fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 2 },
  advice: { fontSize: 13, fontWeight: '700', marginTop: 8 },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 12 },
  tile: { flex: 1, backgroundColor: colors.card, borderRadius: 14, paddingVertical: 12, alignItems: 'center' },
  tileValue: { fontSize: 22, fontWeight: '800' },
  tileLabel: { fontSize: 12, color: colors.muted, fontWeight: '600', marginTop: 2 },
  histRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  histBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  histDate: { fontSize: 15, fontWeight: '600', color: colors.text },
  histStatus: { fontSize: 13, fontWeight: '800' },
});
