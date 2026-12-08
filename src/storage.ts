// Persistence layer. Today this keeps data on the device only.
// To share between family members' phones, replace load/save with a synced backend
// (e.g. Supabase or Firebase) — the screens only talk to the store, not to this file.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, CalEvent, defaultSettings, emptyState, Member, Task } from './types';
import { weekIndex } from './dates';

const KEY = 'parent-care/state/v1';

/** Upgrades data saved by the first version (parent-care only) to the current shape. */
function migrate(raw: any): AppState {
  if (!raw || typeof raw !== 'object') return emptyState;
  if (raw.version === 2) {
    return { ...emptyState, ...raw, settings: { ...defaultSettings, ...raw.settings } };
  }
  // v1: siblings caring for a parent; "appointments" and "reports".
  const members: Member[] = (raw.members ?? []).map((m: any) => ({
    ...m,
    role: m.role === 'parent' ? 'care' : 'member',
  }));
  const events: CalEvent[] = (raw.appointments ?? []).map((a: any) => ({
    id: a.id,
    kind: 'appointment',
    title: a.title ?? '',
    place: a.place ?? '',
    who: a.doctor ?? '',
    date: a.date,
    time: a.time,
    companionId: a.companionId ?? null,
    notes: a.notes ?? '',
    remind: [60, 1440],
  }));
  const tasks: Task[] = (raw.tasks ?? []).map((t: any) => ({ kind: 'task', ...t }));
  return {
    ...emptyState,
    mode: members.length ? 'family' : null,
    members,
    meId: raw.meId ?? null,
    medications: raw.medications ?? [],
    doseLogs: raw.doseLogs ?? [],
    events,
    docs: raw.reports ?? [],
    tasks,
    visitOrder: raw.visitOrder ?? [],
    visitAnchor: raw.visitAnchor ?? weekIndex(),
    // The first version was Arabic-only: keep it Arabic for existing users.
    settings: { ...defaultSettings, lang: 'ar' },
  };
}

export async function loadState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? migrate(JSON.parse(raw)) : emptyState;
  } catch {
    return emptyState;
  }
}

export async function saveState(state: AppState): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(state));
}

export async function clearState(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}
