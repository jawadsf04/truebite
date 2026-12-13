// Local reminders (gym, walks, weigh-in, supplements). Phones only: on web these are no-ops.
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

export const notificationsSupported = Platform.OS !== 'web';

let configured = false;
function configure() {
  if (configured || !notificationsSupported) return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function ensurePermission(): Promise<boolean> {
  if (!notificationsSupported) return false;
  configure();
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Reminders',
      importance: AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** Schedules one weekly notification per weekday (1 = Sunday ... 7 = Saturday). Returns ids. */
export async function scheduleWeekly(
  title: string,
  body: string,
  days: number[],
  hour: number,
  minute: number,
): Promise<string[]> {
  if (!(await ensurePermission())) return [];
  const ids: string[] = [];
  const everyDay = days.length === 7;
  if (everyDay) {
    ids.push(
      await Notifications.scheduleNotificationAsync({
        content: { title, body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: 'reminders' },
      }),
    );
    return ids;
  }
  for (const weekday of days) {
    ids.push(
      await Notifications.scheduleNotificationAsync({
        content: { title, body },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday,
          hour,
          minute,
          channelId: 'reminders',
        },
      }),
    );
  }
  return ids;
}

export async function cancel(ids: (string | undefined)[]) {
  if (!notificationsSupported) return;
  await Promise.all(ids.filter(Boolean).map((id) => Notifications.cancelScheduledNotificationAsync(id!)));
}

/** Notification ids belong to one phone. After loading an account's data, schedule its reminders here. */
export async function rescheduleAll(): Promise<void> {
  if (!notificationsSupported) return;
  // Lazy import avoids a circular import between store and notify.
  const { useStore } = await import('./store');
  const s = useStore.getState();
  if (!s.supplements.some((x) => x.remind) && !Object.values(s.reminders).some((r) => r.enabled)) return;
  if (!(await ensurePermission())) return;
  await Notifications.cancelAllScheduledNotificationsAsync();

  const reminderText = {
    gym: ['Workout time 💪', 'Your future self will thank you. Time for the gym!'],
    walk: ['Time for a walk 🚶‍♀️', 'A 20-minute walk adds about 2,000 steps. Let’s go!'],
    weighIn: ['Morning weigh-in ⚖️', 'Step on the scale before breakfast and log it in TrueBite.'],
  } as const;
  const reminders = { ...s.reminders };
  for (const k of Object.keys(reminders) as (keyof typeof reminders)[]) {
    const r = reminders[k];
    const ids = r.enabled && r.days.length ? await scheduleWeekly(reminderText[k][0], reminderText[k][1], r.days, r.hour, r.minute) : [];
    reminders[k] = { ...r, notificationIds: ids };
  }
  const supplements = [];
  for (const sup of s.supplements) {
    const ids = sup.remind
      ? await scheduleWeekly(`Time for your ${sup.name} 💊`, sup.dose ? `Take ${sup.dose} now.` : 'Tap to check it off in TrueBite.', [1, 2, 3, 4, 5, 6, 7], sup.hour, sup.minute)
      : [];
    supplements.push({ ...sup, notificationId: ids[0] });
  }
  // Device-only ids: don't bump updatedAt, so this doesn't count as a user change.
  useStore.setState({ reminders, supplements });
}

export async function cancelAllOnDevice() {
  if (!notificationsSupported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export const fmtTime =(h: number, m: number) => {
  const am = h < 12;
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, '0')} ${am ? 'AM' : 'PM'}`;
};
