import { useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CalendarModal } from '../../components/CalendarModal';
import { useDialog } from '../../components/Dialog';
import { Sheet } from '../../components/Sheet';
import { Button, Card, Chip, ListRow, Muted, SectionTitle, Stepper } from '../../components/ui';
import { createDefaultData } from '../../data/defaults';
import { eraseRecords, parseData, restoreTimetable, updateSettings } from '../../lib/actions';
import { fmtHourMinute, formatLong } from '../../lib/dates';
import { cleanName, cleanRoll, nameError, rollError } from '../../lib/profile';
import { remindersSupported, requestReminderPermission } from '../../lib/reminders';
import { useStore } from '../../lib/store';
import type { Settings } from '../../lib/types';
import { colors } from '../../theme';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function SettingsScreen() {
  const { data, update } = useStore();
  const { confirm, alert } = useDialog();
  const s = data.settings;
  const set = (patch: Partial<Settings>) => update((d) => updateSettings(d, patch));

  const [calOpen, setCalOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [copied, setCopied] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [pName, setPName] = useState('');
  const [pRoll, setPRoll] = useState('');
  const [pClass, setPClass] = useState('');
  const [pTried, setPTried] = useState(false);
  const pNameErr = nameError(pName);
  const pRollErr = rollError(pRoll);

  const openProfile = () => {
    setPName(s.studentName);
    setPRoll(s.rollNo);
    setPClass(s.className);
    setPTried(false);
    setProfileOpen(true);
  };

  const saveProfile = () => {
    setPTried(true);
    if (pNameErr || pRollErr) return;
    set({ studentName: cleanName(pName), rollNo: cleanRoll(pRoll), className: pClass.trim() });
    setProfileOpen(false);
  };

  const switchStudent = async () => {
    const ok = await confirm({
      title: 'Switch student?',
      message: `All attendance for ${s.studentName} (${s.rollNo}) on this phone will be erased. Export a backup first if you need it.`,
      confirmText: 'Erase and switch',
      destructive: true,
    });
    if (ok) update(() => createDefaultData());
  };

  const json = JSON.stringify(data);

  const toggleReminder = async (on: boolean) => {
    if (!on) return set({ reminderOn: false });
    const granted = await requestReminderPermission();
    if (!granted) {
      await alert('Notifications are off', 'Allow notifications for this app in your phone settings, then try again.');
      return;
    }
    set({ reminderOn: true });
  };

  const doExport = async () => {
    if (Platform.OS === 'web') {
      setCopied(false);
      setExportOpen(true);
      return;
    }
    try {
      await Share.share({ title: 'Attendance backup', message: json });
    } catch {
      setExportOpen(true);
    }
  };

  const copyBackup = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const doImport = async () => {
    let parsed;
    try {
      parsed = parseData(JSON.parse(importText.trim()));
    } catch (e) {
      setImportOpen(false);
      await wait(Platform.OS === 'ios' ? 450 : 50);
      await alert("Couldn't restore", e instanceof Error ? e.message : 'That text is not a valid backup.');
      return;
    }
    setImportOpen(false);
    await wait(Platform.OS === 'ios' ? 450 : 50);
    const ok = await confirm({
      title: 'Replace all data?',
      message: 'Your current timetable and attendance on this phone will be replaced by the backup.',
      confirmText: 'Restore',
      destructive: true,
    });
    if (ok) {
      update(() => parsed);
      setImportText('');
    }
  };

  const danger = async (kind: 'records' | 'timetable' | 'all') => {
    const copy = {
      records: ['Erase attendance?', 'All marks, holidays and extra classes will be deleted. Your timetable stays.'],
      timetable: ['Restore original timetable?', 'Subjects and timetable go back to the Sem VI timetable. Attendance stays.'],
      all: ['Erase everything?', 'The app goes back to how it was on first install.'],
    }[kind];
    const ok = await confirm({ title: copy[0], message: copy[1], confirmText: 'Yes, continue', destructive: true });
    if (!ok) return;
    if (kind === 'records') update(eraseRecords);
    if (kind === 'timetable') update(restoreTimetable);
    if (kind === 'all') update(() => createDefaultData());
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Settings</Text>

        <SectionTitle>Student</SectionTitle>
        <Card style={{ paddingVertical: 4 }}>
          <ListRow icon="person-outline" title={s.studentName} subtitle="Name" />
          <ListRow icon="id-card-outline" title={s.rollNo} subtitle="Roll number" />
          <ListRow icon="school-outline" title={s.className || '—'} subtitle="Class" />
          <ListRow icon="create-outline" title="Edit details" onPress={openProfile} />
          <ListRow
            icon="swap-horizontal"
            title="Switch student"
            subtitle="Erase this phone's data and sign up again"
            danger
            onPress={switchStudent}
            last
          />
        </Card>

        <SectionTitle>Attendance rules</SectionTitle>
        <Card>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Minimum required</Text>
              <Muted>Used for "can miss" and "must attend"</Muted>
            </View>
            <Stepper value={s.target} onChange={(v) => set({ target: v })} min={50} max={100} step={5} format={(n) => `${n}%`} />
          </View>
          <View style={styles.divider} />
          <Text style={styles.rowTitle}>Count attendance</Text>
          <View style={styles.chips}>
            <Chip label="Per hour" selected={s.countMode === 'hours'} onPress={() => set({ countMode: 'hours' })} />
            <Chip label="Per class" selected={s.countMode === 'sessions'} onPress={() => set({ countMode: 'sessions' })} />
          </View>
          <Muted style={{ marginTop: 8 }}>
            {s.countMode === 'hours'
              ? 'A 3-hour lab counts as 3 hours. Most universities count this way.'
              : 'Each class or lab block counts as 1, whatever its length.'}
          </Muted>
          <View style={styles.divider} />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Follow academic calendar</Text>
              <Muted>2026-27 FEAT: holidays, vacation and Saturday day orders are applied automatically</Muted>
            </View>
            <Switch
              value={s.useCalendar}
              onValueChange={(v) => set({ useCalendar: v })}
              trackColor={{ true: colors.primary, false: colors.border }}
            />
          </View>
          <View style={styles.divider} />
          <Pressable onPress={() => setCalOpen(true)} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Semester started on</Text>
              <Muted>Unmarked days are counted from this date</Muted>
            </View>
            <Text style={styles.value}>{formatLong(s.semesterStart)}</Text>
          </Pressable>
        </Card>

        <SectionTitle>Daily reminder</SectionTitle>
        <Card>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Remind me to mark attendance</Text>
              <Muted>{remindersSupported ? 'A notification every day' : 'Available in the Android / iPhone app'}</Muted>
            </View>
            <Switch
              value={s.reminderOn}
              onValueChange={toggleReminder}
              disabled={!remindersSupported}
              trackColor={{ true: colors.primary, false: colors.border }}
            />
          </View>
          {s.reminderOn ? (
            <>
              <View style={styles.divider} />
              <View style={styles.row}>
                <Text style={[styles.rowTitle, { flex: 1 }]}>At {fmtHourMinute(s.reminderHour, s.reminderMinute)}</Text>
              </View>
              <View style={[styles.row, { marginTop: 8, gap: 8 }]}>
                <Stepper value={s.reminderHour} onChange={(v) => set({ reminderHour: v })} min={0} max={23} format={(h) => fmtHourMinute(h, 0).replace(':00', '')} />
                <Stepper value={s.reminderMinute} onChange={(v) => set({ reminderMinute: v })} min={0} max={55} step={5} format={(m) => `:${m < 10 ? '0' : ''}${m}`} />
              </View>
            </>
          ) : null}
        </Card>

        <SectionTitle>Backup</SectionTitle>
        <Card style={{ paddingVertical: 4 }}>
          <ListRow icon="share-outline" title="Export backup" subtitle="Save it to WhatsApp, Drive or Notes" onPress={doExport} />
          <ListRow
            icon="download-outline"
            title="Restore from backup"
            subtitle="Paste a backup you exported earlier"
            onPress={() => setImportOpen(true)}
            last
          />
        </Card>
        <Muted style={{ marginTop: 8 }}>Everything is stored only on this phone. Export a backup before changing phones.</Muted>

        <SectionTitle>Reset</SectionTitle>
        <Card style={{ paddingVertical: 4 }}>
          <ListRow icon="refresh-outline" title="Restore original timetable" onPress={() => danger('timetable')} />
          <ListRow icon="trash-outline" title="Erase attendance records" danger onPress={() => danger('records')} />
          <ListRow icon="nuclear-outline" title="Erase everything" danger onPress={() => danger('all')} last />
        </Card>

        <Muted style={styles.about}>
          CSE-DS (Attendance) · v1.2{'\n'}Preloaded with the B.E. CSE (Data Science) Sem VI timetable, Annamalai University.
        </Muted>
      </ScrollView>

      <CalendarModal
        visible={calOpen}
        value={s.semesterStart}
        title="Semester start date"
        onSelect={(k) => set({ semesterStart: k })}
        onClose={() => setCalOpen(false)}
      />

      <Sheet visible={profileOpen} onClose={() => setProfileOpen(false)} title="Edit details">
        <Text style={styles.fieldLabel}>Full name</Text>
        <TextInput
          value={pName}
          onChangeText={setPName}
          autoCapitalize="words"
          placeholder="Full name"
          placeholderTextColor={colors.faint}
          style={[styles.box, pTried && pNameErr ? styles.boxError : null]}
          maxLength={60}
        />
        {pTried && pNameErr ? <Text style={styles.error}>{pNameErr}</Text> : null}
        <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Roll number</Text>
        <TextInput
          value={pRoll}
          onChangeText={setPRoll}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="Roll number"
          placeholderTextColor={colors.faint}
          style={[styles.box, pTried && pRollErr ? styles.boxError : null]}
          maxLength={24}
        />
        {pTried && pRollErr ? <Text style={styles.error}>{pRollErr}</Text> : null}
        <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Class</Text>
        <TextInput
          value={pClass}
          onChangeText={setPClass}
          placeholder="e.g. B.E. CSE (Data Science) · Sem VI"
          placeholderTextColor={colors.faint}
          style={styles.box}
        />
        <Button label="Save" icon="checkmark" onPress={saveProfile} style={{ marginTop: 18 }} />
      </Sheet>

      <Sheet visible={exportOpen} onClose={() => setExportOpen(false)} title="Backup">
        <Muted style={{ marginBottom: 10 }}>Copy this text and keep it somewhere safe. Paste it into "Restore from backup" to bring your data back.</Muted>
        <TextInput value={json} editable={false} multiline style={styles.code} selectTextOnFocus />
        {Platform.OS === 'web' ? (
          <Button label={copied ? 'Copied' : 'Copy to clipboard'} icon={copied ? 'checkmark' : 'copy-outline'} onPress={copyBackup} style={{ marginTop: 12 }} />
        ) : null}
      </Sheet>

      <Sheet visible={importOpen} onClose={() => setImportOpen(false)} title="Restore from backup">
        <Muted style={{ marginBottom: 10 }}>Paste the backup text below.</Muted>
        <TextInput
          value={importText}
          onChangeText={setImportText}
          multiline
          placeholder='{"version":1, …}'
          placeholderTextColor={colors.faint}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.code}
        />
        <Button label="Restore" icon="download-outline" disabled={!importText.trim()} onPress={doImport} style={{ marginTop: 12 }} />
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text, marginBottom: 2 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: colors.muted, marginBottom: 4 },
  box: {
    fontSize: 16,
    color: colors.text,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  boxError: { borderColor: colors.red },
  error: { color: colors.red, fontSize: 13, fontWeight: '600', marginTop: 6 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  value: { fontSize: 14, fontWeight: '700', color: colors.primary },
  chips: { flexDirection: 'row', gap: 8, marginTop: 10 },
  code: {
    minHeight: 140,
    maxHeight: 260,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 10,
    fontSize: 12,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
    color: colors.text,
    textAlignVertical: 'top',
  },
  about: { textAlign: 'center', marginTop: 28, lineHeight: 19 },
});
