import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export const remindersSupported = true;

const CHANNEL_ID = 'reminders';
let initialised = false;

export async function initReminders() {
  if (initialised) return;
  initialised = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Daily attendance reminder',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}

export async function requestReminderPermission(): Promise<boolean> {
  await initReminders();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const res = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return res.granted || res.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

export async function syncReminder(on: boolean, hour: number, minute: number) {
  await initReminders();
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!on) return;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Mark today's attendance",
      body: 'Takes a few seconds and keeps your percentage accurate.',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: CHANNEL_ID,
    },
  });
}
