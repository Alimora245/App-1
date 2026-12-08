// Local phone notifications: medicine times, events and task due dates.
// Everything is rescheduled from the current data whenever it changes, so the
// phone's queue always matches what is in the app.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AppState, EventKind, Lang } from './types';
import { caredFor, isFamily } from './store';
import { formatTime, relativeDay, toDate } from './dates';

export const notificationsSupported = Platform.OS === 'ios' || Platform.OS === 'android';

const CHANNEL = 'reminders';
// iOS keeps at most 64 pending notifications per app.
const MAX_SCHEDULED = 60;

let configured = false;

export async function configureNotifications(): Promise<void> {
  if (!notificationsSupported || configured) return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
    });
  }
}

/** Asks the phone for permission if needed. Returns whether notifications can be shown. */
export async function ensurePermission(): Promise<boolean> {
  if (!notificationsSupported) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

const EVENT_EMOJI: Record<EventKind, string> = {
  appointment: '🏥',
  exam: '📝',
  reminder: '🔔',
  other: '📌',
};

function beforeText(min: number, lang: Lang): string {
  const ar = lang === 'ar';
  if (min === 0) return ar ? 'الآن' : 'now';
  if (min < 60) return ar ? `بعد ${min} دقيقة` : `in ${min} min`;
  if (min < 1440) {
    const h = Math.round(min / 60);
    return ar ? (h === 1 ? 'بعد ساعة' : h === 2 ? 'بعد ساعتين' : `بعد ${h} ساعات`) : `in ${h} hour${h > 1 ? 's' : ''}`;
  }
  const d = Math.round(min / 1440);
  return ar ? (d === 1 ? 'غداً' : `بعد ${d} أيام`) : d === 1 ? 'tomorrow' : `in ${d} days`;
}

interface Planned {
  at: Date | { hour: number; minute: number }; // a date, or daily at hour:minute
  title: string;
  body: string;
}

export function planNotifications(state: AppState, lang: Lang, now = new Date()): Planned[] {
  const ar = lang === 'ar';
  const care = isFamily(state) ? caredFor(state).map((m) => m.name).join(ar ? ' و' : ' & ') : '';
  const daily: Planned[] = [];
  const once: Planned[] = [];

  for (const med of state.medications) {
    if (!med.active) continue;
    for (const t of med.times) {
      const [hour, minute] = t.split(':').map(Number);
      daily.push({
        at: { hour, minute },
        title: ar ? `💊 موعد الدواء${care ? ` — ${care}` : ''}` : `💊 Medicine time${care ? ` — ${care}` : ''}`,
        body: [med.name, med.dose].filter(Boolean).join(' · '),
      });
    }
  }

  for (const ev of state.events) {
    const start = toDate(ev.date, ev.time);
    for (const min of ev.remind) {
      const at = new Date(start.getTime() - min * 60000);
      if (at <= now) continue;
      const when = min === 0 ? formatTime(ev.time, lang) : `${beforeText(min, lang)} — ${relativeDay(ev.date, lang)} ${formatTime(ev.time, lang)}`;
      once.push({
        at,
        title: `${EVENT_EMOJI[ev.kind]} ${ev.title}`,
        body: [when, ev.place].filter(Boolean).join(' · '),
      });
    }
  }

  for (const task of state.tasks) {
    if (task.done || !task.dueDate) continue;
    const at = toDate(task.dueDate, '09:00');
    if (at <= now) continue;
    once.push({
      at,
      title: task.kind === 'need' ? (ar ? '🛒 لا تنسَ' : "🛒 Don't forget") : ar ? '✅ مهمة اليوم' : '✅ Task due today',
      body: task.title,
    });
  }

  once.sort((a, b) => (a.at as Date).getTime() - (b.at as Date).getTime());
  return [...daily, ...once].slice(0, MAX_SCHEDULED);
}

/** Replace every scheduled notification with the ones the current data calls for. */
export async function rescheduleAll(state: AppState, lang: Lang): Promise<number> {
  if (!notificationsSupported) return 0;
  await configureNotifications();
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!state.settings.notifications || state.mode === null) return 0;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return 0;

  const plan = planNotifications(state, lang);
  for (const p of plan) {
    const trigger: Notifications.NotificationTriggerInput =
      p.at instanceof Date
        ? { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.at, channelId: CHANNEL }
        : {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: p.at.hour,
            minute: p.at.minute,
            channelId: CHANNEL,
          };
    await Notifications.scheduleNotificationAsync({
      content: { title: p.title, body: p.body, sound: 'default' },
      trigger,
    });
  }
  return plan.length;
}

/** Sends one notification a few seconds from now, to check they work. */
export async function sendTest(lang: Lang): Promise<boolean> {
  if (!(await ensurePermission())) return false;
  await configureNotifications();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: lang === 'ar' ? '🔔 تجربة التنبيهات' : '🔔 Test notification',
      body: lang === 'ar' ? 'التنبيهات تعمل على هذا الهاتف.' : 'Notifications are working on this phone.',
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 3, channelId: CHANNEL },
  });
  return true;
}
