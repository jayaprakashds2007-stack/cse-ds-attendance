import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProgressRing } from '../../components/ProgressRing';
import { Sheet } from '../../components/Sheet';
import { Button, Card, Muted, ProgressBar, SectionTitle, SubjectBadge } from '../../components/ui';
import { todayKey } from '../../lib/dates';
import { workingDaysFrom } from '../../lib/calendar';
import { buildReportText } from '../../lib/report';
import { useStore } from '../../lib/store';
import { advice, computeStats, fmtPercent, percent, unitLabel, type Tally } from '../../lib/stats';
import type { CountMode, Subject } from '../../lib/types';
import { colors, healthColor } from '../../theme';

export default function ReportScreen() {
  const { data } = useStore();
  const stats = useMemo(() => computeStats(data), [data]);
  const { target, countMode } = data.settings;
  const overallPct = percent(stats.overall);
  const overallAdvice = advice(stats.overall, target, countMode);
  const color = healthColor[overallAdvice.health];
  const tracked = data.subjects.filter((s) => s.tracked);
  const untracked = data.subjects.filter((s) => !s.tracked);
  const lowCount = tracked.filter((s) => advice(stats.bySubject[s.id], target, countMode).health === 'low').length;
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const reportText = useMemo(() => buildReportText(data, todayKey()), [data]);

  const share = async () => {
    if (Platform.OS === 'web') {
      setCopied(false);
      setShareOpen(true);
      return;
    }
    try {
      await Share.share({ title: 'Attendance report', message: reportText });
    } catch {
      setShareOpen(true);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Report</Text>
            <Muted>
              {data.settings.studentName} · Roll No {data.settings.rollNo}
            </Muted>
          </View>
          <Button label="Share" icon="share-social-outline" variant="soft" small onPress={share} />
        </View>
        <Card style={styles.overall}>
          <ProgressRing size={140} stroke={13} value={overallPct} color={color}>
            <Text style={[styles.bigPct, { color }]}>{fmtPercent(overallPct)}</Text>
            <Text style={styles.ringCaption}>overall</Text>
          </ProgressRing>
          <Text style={[styles.advice, { color }]}>{overallAdvice.text}</Text>
          <View style={styles.tiles}>
            <Tile label="Attended" value={stats.overall.attended} color={colors.green} />
            <Tile label="Missed" value={stats.overall.absent} color={colors.red} />
            <Tile label="Total" value={stats.overall.total} color={colors.text} />
          </View>
          <Muted style={{ marginTop: 10, textAlign: 'center' }}>
            Target {target}% · counted per {countMode === 'hours' ? 'hour (a 3-hour lab = 3)' : 'class (a lab = 1)'}
          </Muted>
          {data.settings.useCalendar && workingDaysFrom(todayKey()) > 0 ? (
            <Muted style={{ marginTop: 4, textAlign: 'center' }}>
              {workingDaysFrom(todayKey())} working days left this semester
            </Muted>
          ) : null}
        </Card>

        {lowCount > 0 ? (
          <View style={styles.warn}>
            <Ionicons name="warning" size={18} color={colors.red} />
            <Text style={styles.warnText}>
              {lowCount} {lowCount === 1 ? 'subject is' : 'subjects are'} below {target}%
            </Text>
          </View>
        ) : null}

        <SectionTitle>Subjects</SectionTitle>
        {tracked.map((s) => (
          <SubjectRow key={s.id} subject={s} tally={stats.bySubject[s.id]} target={target} mode={countMode} />
        ))}

        {untracked.length > 0 ? (
          <>
            <SectionTitle>Not counted in overall</SectionTitle>
            {untracked.map((s) => (
              <SubjectRow key={s.id} subject={s} tally={stats.bySubject[s.id]} target={target} mode={countMode} dim />
            ))}
          </>
        ) : null}
      </ScrollView>

      <Sheet visible={shareOpen} onClose={() => setShareOpen(false)} title="Share report">
        <Muted style={{ marginBottom: 10 }}>Copy this and paste it into WhatsApp or an email to your tutor.</Muted>
        <TextInput value={reportText} editable={false} multiline style={styles.code} />
        <Button
          label={copied ? 'Copied' : 'Copy report'}
          icon={copied ? 'checkmark' : 'copy-outline'}
          onPress={copy}
          style={{ marginTop: 12 }}
        />
      </Sheet>
    </SafeAreaView>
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

function SubjectRow({
  subject,
  tally,
  target,
  mode,
  dim,
}: {
  subject: Subject;
  tally: Tally;
  target: number;
  mode: CountMode;
  dim?: boolean;
}) {
  const p = percent(tally);
  const a = advice(tally, target, mode);
  const color = dim ? colors.faint : healthColor[a.health];
  return (
    <Pressable onPress={() => router.push({ pathname: '/subject/[id]', params: { id: subject.id } })}>
      {({ pressed }) => (
        <Card style={[styles.row, pressed && { opacity: 0.7 }, dim && { opacity: 0.85 }]}>
          <View style={styles.rowTop}>
            <SubjectBadge short={subject.short} color={subject.color} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowName} numberOfLines={1}>
                {subject.name}
              </Text>
              <Text style={styles.rowCode} numberOfLines={1}>
                {subject.code} · {tally.attended}/{tally.total} {unitLabel(mode, tally.total)}
              </Text>
            </View>
            <Text style={[styles.rowPct, { color }]}>{fmtPercent(p)}</Text>
          </View>
          <View style={{ marginTop: 10 }}>
            <ProgressBar value={p} color={color} marker={target} />
          </View>
          <Text style={[styles.rowAdvice, { color: a.health === 'none' ? colors.faint : color }]}>{a.text}</Text>
        </Card>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  code: {
    minHeight: 200,
    maxHeight: 320,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 10,
    fontSize: 13,
    lineHeight: 19,
    color: colors.text,
    textAlignVertical: 'top',
  },
  overall: { alignItems: 'center', paddingVertical: 22 },
  bigPct: { fontSize: 30, fontWeight: '800' },
  ringCaption: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  advice: { fontSize: 15, fontWeight: '700', marginTop: 14, textAlign: 'center' },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 16, alignSelf: 'stretch' },
  tile: { flex: 1, backgroundColor: colors.graySoft, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  tileValue: { fontSize: 20, fontWeight: '800' },
  tileLabel: { fontSize: 12, color: colors.muted, fontWeight: '600', marginTop: 2 },
  warn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.redSoft,
    borderRadius: 14,
    padding: 12,
    marginTop: 14,
  },
  warnText: { color: '#991B1B', fontWeight: '700', fontSize: 13 },
  row: { marginBottom: 10, padding: 14 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowName: { fontSize: 15, fontWeight: '700', color: colors.text },
  rowCode: { fontSize: 12, color: colors.muted, marginTop: 2 },
  rowPct: { fontSize: 18, fontWeight: '800' },
  rowAdvice: { fontSize: 12, fontWeight: '600', marginTop: 8 },
});
