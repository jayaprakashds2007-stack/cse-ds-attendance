import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DialogProvider } from '../components/Dialog';
import { isRegistered } from '../lib/profile';
import { initReminders, remindersSupported, syncReminder } from '../lib/reminders';
import { StoreProvider, useStore } from '../lib/store';
import { colors } from '../theme';

function ReminderSync() {
  const { data, ready } = useStore();
  const { reminderOn, reminderHour, reminderMinute } = data.settings;
  useEffect(() => {
    if (!remindersSupported) return;
    initReminders().catch(() => {});
  }, []);
  useEffect(() => {
    if (!ready || !remindersSupported) return;
    syncReminder(reminderOn, reminderHour, reminderMinute).catch(() => {});
  }, [ready, reminderOn, reminderHour, reminderMinute]);
  return null;
}

function AppStack() {
  const { ready, data } = useStore();
  const registered = isRegistered(data.settings);
  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.bg },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      {/* Nothing is reachable until the student has given a name and roll number. */}
      <Stack.Protected guard={registered}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="subject/[id]" options={{ title: 'Subject' }} />
        <Stack.Screen name="subject-edit" options={{ title: 'Edit subject', presentation: 'modal' }} />
      </Stack.Protected>
      <Stack.Protected guard={!registered}>
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <DialogProvider>
          <StatusBar style="dark" />
          <ReminderSync />
          <View style={styles.outer}>
            <View style={styles.inner}>
              <AppStack />
            </View>
          </View>
        </DialogProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: Platform.OS === 'web' ? '#E5E7F0' : colors.bg },
  inner: Platform.select({
    web: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center', backgroundColor: colors.bg, overflow: 'hidden' },
    default: { flex: 1 },
  }),
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
});
