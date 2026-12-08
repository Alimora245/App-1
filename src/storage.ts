// Persistence layer. Today this keeps the family's data on the device only.
// To share between siblings' phones, replace load/save with a synced backend
// (e.g. Supabase or Firebase) — the screens only talk to the store, not to this file.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, emptyState } from './types';
import { weekIndex } from './dates';

const KEY = 'parent-care/state/v1';

export async function loadState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return emptyState;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return { ...emptyState, ...parsed, visitAnchor: parsed.visitAnchor ?? weekIndex(), version: 1 };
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
