import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useDialog } from '../components/Dialog';
import { Button, Card, SubjectBadge } from '../components/ui';
import { deleteSubject, uid, upsertSubject } from '../lib/actions';
import { useStore } from '../lib/store';
import { colors, subjectPalette } from '../theme';

export default function SubjectEditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, update } = useStore();
  const { confirm, alert } = useDialog();
  const existing = id ? data.subjects.find((s) => s.id === id) : undefined;

  const [short, setShort] = useState(existing?.short ?? '');
  const [name, setName] = useState(existing?.name ?? '');
  const [code, setCode] = useState(existing?.code ?? '');
  const [category, setCategory] = useState(existing?.category ?? '');
  const [faculty, setFaculty] = useState(existing?.faculty ?? '');
  const [room, setRoom] = useState(existing?.room ?? '');
  const [color, setColor] = useState(
    existing?.color ?? subjectPalette[data.subjects.length % subjectPalette.length],
  );
  const [tracked, setTracked] = useState(existing?.tracked ?? true);

  const save = async () => {
    if (!short.trim() || !name.trim()) {
      await alert('Missing details', 'Enter a short code and a subject name.');
      return;
    }
    update((d) =>
      upsertSubject(d, {
        id: existing?.id ?? uid(),
        short: short.trim(),
        name: name.trim(),
        code: code.trim(),
        category: category.trim(),
        faculty: faculty.trim(),
        room: room.trim(),
        color,
        tracked,
      }),
    );
    router.back();
  };

  const remove = async () => {
    if (!existing) return;
    const ok = await confirm({
      title: `Delete ${existing.name}?`,
      message: 'This removes it from the timetable and deletes its attendance history.',
      confirmText: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    update((d) => deleteSubject(d, existing.id));
    router.dismissAll();
  };

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit subject' : 'New subject' }} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.preview}>
          <SubjectBadge short={short.trim() || '?'} color={color} size={56} />
          <Text style={styles.previewName} numberOfLines={2}>
            {name.trim() || 'Subject name'}
          </Text>
        </View>

        <Card>
          <Field label="Short code (badge)" value={short} onChange={setShort} placeholder="e.g. A, G1, P&T" maxLength={6} />
          <Field label="Subject name" value={name} onChange={setName} placeholder="e.g. Cloud Computing" />
          <Field label="Course code" value={code} onChange={setCode} placeholder="e.g. 22DSPC602" autoCapitalize="characters" />
          <Field label="Type" value={category} onChange={setCategory} placeholder="Core, Elective, Lab…" />
          <Field label="Faculty" value={faculty} onChange={setFaculty} placeholder="e.g. Dr. G. Ramachandran" />
          <Field label="Room / lab" value={room} onChange={setRoom} placeholder="e.g. Hall 2317" last />
        </Card>

        <Text style={styles.label}>Colour</Text>
        <View style={styles.palette}>
          {subjectPalette.map((c) => (
            <Pressable
              key={c}
              onPress={() => setColor(c)}
              accessibilityLabel={`Colour ${c}`}
              style={[styles.swatch, { backgroundColor: c }, color === c && styles.swatchActive]}
            />
          ))}
        </View>

        <Card style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.switchTitle}>Count in overall %</Text>
            <Text style={styles.switchSub}>Turn off for Library or non-credit sessions</Text>
          </View>
          <Switch value={tracked} onValueChange={setTracked} trackColor={{ true: colors.primary, false: colors.border }} />
        </Card>

        <Button label={existing ? 'Save changes' : 'Add subject'} icon="checkmark" onPress={save} style={{ marginTop: 20 }} />
        {existing ? (
          <Button label="Delete subject" icon="trash-outline" variant="danger" onPress={remove} style={{ marginTop: 10 }} />
        ) : null}
      </ScrollView>
    </>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  autoCapitalize,
  last,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  last?: boolean;
}) {
  return (
    <View style={[styles.field, !last && styles.fieldBorder]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.faint}
        maxLength={maxLength}
        autoCapitalize={autoCapitalize ?? 'words'}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  preview: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  previewName: { flex: 1, fontSize: 20, fontWeight: '800', color: colors.text },
  field: { paddingVertical: 10 },
  fieldBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: colors.muted, marginBottom: 4 },
  input: { fontSize: 16, color: colors.text, paddingVertical: 4 },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, marginTop: 20, marginBottom: 10 },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { width: 36, height: 36, borderRadius: 18 },
  swatchActive: { borderWidth: 3, borderColor: colors.text },
  switchRow: { flexDirection: 'row', alignItems: 'center', marginTop: 20, gap: 12 },
  switchTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  switchSub: { fontSize: 13, color: colors.muted, marginTop: 2 },
});
