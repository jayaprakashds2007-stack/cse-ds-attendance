import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState, type ComponentRef } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card } from '../components/ui';
import { updateSettings } from '../lib/actions';
import { cleanName, cleanRoll, nameError, rollError } from '../lib/profile';
import { useStore } from '../lib/store';
import { colors } from '../theme';

export default function WelcomeScreen() {
  const { data, update } = useStore();
  const [name, setName] = useState(data.settings.studentName);
  const [roll, setRoll] = useState(data.settings.rollNo);
  const [tried, setTried] = useState(false);
  const rollRef = useRef<ComponentRef<typeof TextInput>>(null);

  const nErr = nameError(name);
  const rErr = rollError(roll);

  const submit = () => {
    setTried(true);
    if (nErr || rErr) return;
    update((d) => updateSettings(d, { studentName: cleanName(name), rollNo: cleanRoll(roll) }));
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <Image
              source={require('../../assets/logo.png')}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="University emblem"
            />
            <Text style={styles.title}>Attendance</Text>
            <Text style={styles.appName}>CSE-DS</Text>
            <Text style={styles.subtitle}>Welcome! Track your class attendance and know exactly how many hours you can miss.</Text>
            <View style={styles.classTag}>
              <Ionicons name="school-outline" size={16} color={colors.primary} />
              <Text style={styles.classText}>{data.settings.className || 'Your class'}</Text>
            </View>
          </View>

          <Card style={{ padding: 18 }}>
            <Text style={styles.cardTitle}>Tell us who you are</Text>
            <Text style={styles.cardSub}>Both are needed before you can use the app.</Text>

            <Text style={styles.label}>Full name</Text>
            <View style={[styles.inputWrap, tried && nErr ? styles.inputError : null]}>
              <Ionicons name="person-outline" size={18} color={colors.muted} />
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Priya R"
                placeholderTextColor={colors.faint}
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
                returnKeyType="next"
                onSubmitEditing={() => rollRef.current?.focus()}
                style={styles.input}
                accessibilityLabel="Full name"
                maxLength={60}
              />
            </View>
            {tried && nErr ? <Text style={styles.error}>{nErr}</Text> : null}

            <Text style={styles.label}>Roll number</Text>
            <View style={[styles.inputWrap, tried && rErr ? styles.inputError : null]}>
              <Ionicons name="id-card-outline" size={18} color={colors.muted} />
              <TextInput
                ref={rollRef}
                value={roll}
                onChangeText={setRoll}
                placeholder="e.g. 2205110123"
                placeholderTextColor={colors.faint}
                autoCapitalize="characters"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={submit}
                style={styles.input}
                accessibilityLabel="Roll number"
                maxLength={24}
              />
            </View>
            {tried && rErr ? <Text style={styles.error}>{rErr}</Text> : null}

            <Button label="Continue" icon="arrow-forward" onPress={submit} style={{ marginTop: 22 }} />
          </Card>

          <View style={styles.note}>
            <Ionicons name="lock-closed-outline" size={14} color={colors.muted} />
            <Text style={styles.noteText}>
              Saved only on this phone. Your name and roll number appear on attendance reports you choose to share.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 20, paddingBottom: 40, flexGrow: 1, justifyContent: 'center' },
  hero: { alignItems: 'center', marginBottom: 22 },
  logo: { width: 150, height: 125, marginBottom: 14 },
  title: { fontSize: 32, fontWeight: '800', color: colors.text, letterSpacing: 0.3 },
  appName: { fontSize: 14, fontWeight: '700', color: colors.primary, marginTop: 2 },
  subtitle: { fontSize: 15, color: colors.muted, textAlign: 'center', marginTop: 6, lineHeight: 21, maxWidth: 320 },
  classTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    marginTop: 14,
  },
  classText: { color: colors.primaryDark, fontWeight: '700', fontSize: 13 },
  cardTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  cardSub: { fontSize: 13, color: colors.muted, marginTop: 2 },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, marginTop: 18, marginBottom: 6 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: colors.card,
  },
  inputError: { borderColor: colors.red },
  input: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: 12 },
  error: { color: colors.red, fontSize: 13, fontWeight: '600', marginTop: 6 },
  note: { flexDirection: 'row', gap: 6, marginTop: 18, paddingHorizontal: 6 },
  noteText: { flex: 1, fontSize: 12, color: colors.muted, lineHeight: 17 },
});
