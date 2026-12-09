// Web build: phone notifications are not available. The real implementation is reminders.native.ts.

export const remindersSupported = false;

export async function initReminders() {}

export async function requestReminderPermission(): Promise<boolean> {
  return false;
}

export async function syncReminder(_on: boolean, _hour: number, _minute: number) {}
