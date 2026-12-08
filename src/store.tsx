import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  AppState,
  CalEvent,
  Doc,
  DoseLog,
  emptyState,
  ID,
  Medication,
  Member,
  Mode,
  Settings,
  Task,
} from './types';
import { clearState, loadState, saveState } from './storage';
import { dateKey, weekIndex } from './dates';

export function newId(): ID {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

type Action =
  | { type: 'hydrate'; state: AppState }
  | { type: 'reset' }
  | { type: 'setup'; mode: Mode; members: Member[]; meId: ID }
  | { type: 'setMode'; mode: Mode }
  | { type: 'setMe'; id: ID }
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'upsertMember'; member: Member }
  | { type: 'removeMember'; id: ID }
  | { type: 'setVisitOrder'; order: ID[] }
  | { type: 'upsertMedication'; med: Medication }
  | { type: 'removeMedication'; id: ID }
  | { type: 'giveDose'; log: DoseLog }
  | { type: 'undoDose'; medId: ID; date: string; time: string }
  | { type: 'upsertEvent'; event: CalEvent }
  | { type: 'removeEvent'; id: ID }
  | { type: 'upsertDoc'; doc: Doc }
  | { type: 'removeDoc'; id: ID }
  | { type: 'upsertTask'; task: Task }
  | { type: 'toggleTask'; id: ID; by: ID | null }
  | { type: 'removeTask'; id: ID };

function upsert<T extends { id: ID }>(list: T[], item: T): T[] {
  const i = list.findIndex((x) => x.id === item.id);
  if (i === -1) return [...list, item];
  const copy = list.slice();
  copy[i] = item;
  return copy;
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'hydrate':
      return action.state;
    case 'reset':
      // Keep language and theme; wipe everything else.
      return { ...emptyState, settings: state.settings };
    case 'setup': {
      const order = action.members.filter((m) => m.role === 'member').map((m) => m.id);
      return {
        ...state,
        mode: action.mode,
        members: action.members,
        meId: action.meId,
        visitOrder: order,
        visitAnchor: weekIndex(),
      };
    }
    case 'setMode':
      return { ...state, mode: action.mode };
    case 'setMe':
      return { ...state, meId: action.id };
    case 'settings':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case 'upsertMember': {
      const members = upsert(state.members, action.member);
      const isNewMember = action.member.role === 'member' && !state.visitOrder.includes(action.member.id);
      const visitOrder = isNewMember
        ? [...state.visitOrder, action.member.id]
        : action.member.role === 'care'
          ? state.visitOrder.filter((id) => id !== action.member.id)
          : state.visitOrder;
      const visitAnchor =
        state.visitOrder.length === 0 && visitOrder.length > 0 ? weekIndex() : state.visitAnchor;
      return { ...state, members, visitOrder, visitAnchor };
    }
    case 'removeMember':
      return {
        ...state,
        members: state.members.filter((m) => m.id !== action.id),
        visitOrder: state.visitOrder.filter((id) => id !== action.id),
        meId: state.meId === action.id ? null : state.meId,
        tasks: state.tasks.map((t) => (t.assignedTo === action.id ? { ...t, assignedTo: null } : t)),
        events: state.events.map((e) => (e.companionId === action.id ? { ...e, companionId: null } : e)),
      };
    case 'setVisitOrder':
      // Reordering means: the first in the new list visits this week.
      return { ...state, visitOrder: action.order, visitAnchor: weekIndex() };
    case 'upsertMedication':
      return { ...state, medications: upsert(state.medications, action.med) };
    case 'removeMedication':
      return {
        ...state,
        medications: state.medications.filter((m) => m.id !== action.id),
        doseLogs: state.doseLogs.filter((l) => l.medId !== action.id),
      };
    case 'giveDose': {
      const { medId, date, time } = action.log;
      const already = state.doseLogs.some((l) => l.medId === medId && l.date === date && l.time === time);
      return already ? state : { ...state, doseLogs: [...state.doseLogs, action.log] };
    }
    case 'undoDose':
      return {
        ...state,
        doseLogs: state.doseLogs.filter(
          (l) => !(l.medId === action.medId && l.date === action.date && l.time === action.time),
        ),
      };
    case 'upsertEvent':
      return { ...state, events: upsert(state.events, action.event) };
    case 'removeEvent':
      return { ...state, events: state.events.filter((e) => e.id !== action.id) };
    case 'upsertDoc':
      return { ...state, docs: upsert(state.docs, action.doc) };
    case 'removeDoc':
      return { ...state, docs: state.docs.filter((d) => d.id !== action.id) };
    case 'upsertTask':
      return { ...state, tasks: upsert(state.tasks, action.task) };
    case 'toggleTask':
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id !== action.id
            ? t
            : t.done
              ? { ...t, done: false, doneBy: null, doneAt: null }
              : { ...t, done: true, doneBy: action.by, doneAt: new Date().toISOString() },
        ),
      };
    case 'removeTask':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) };
  }
}

interface StoreValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  ready: boolean;
  resetAll: () => Promise<void>;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, emptyState);
  const [ready, setReady] = useState(false);
  const hydrated = useRef(false);

  useEffect(() => {
    loadState().then((s) => {
      dispatch({ type: 'hydrate', state: s });
      hydrated.current = true;
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (hydrated.current) saveState(state).catch(() => {});
  }, [state]);

  const value = useMemo<StoreValue>(
    () => ({
      state,
      dispatch,
      ready,
      resetAll: async () => {
        await clearState();
        dispatch({ type: 'reset' });
      },
    }),
    [state, ready],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(StoreContext);
  if (!v) throw new Error('useStore must be used inside StoreProvider');
  return v;
}

// ---------- selectors ----------

export function memberById(state: AppState, id: ID | null | undefined): Member | undefined {
  return id ? state.members.find((m) => m.id === id) : undefined;
}

export function helpers(state: AppState): Member[] {
  return state.members.filter((m) => m.role === 'member');
}

export function caredFor(state: AppState): Member[] {
  return state.members.filter((m) => m.role === 'care');
}

export const isFamily = (state: AppState) => state.mode === 'family';

export interface DoseSlot {
  med: Medication;
  time: string;
  log: DoseLog | undefined;
}

/** Every scheduled dose for a day, sorted by time, with its confirmation if any. */
export function doseSlotsFor(state: AppState, date: string = dateKey()): DoseSlot[] {
  const slots: DoseSlot[] = [];
  for (const med of state.medications) {
    if (!med.active) continue;
    for (const time of med.times) {
      const log = state.doseLogs.find((l) => l.medId === med.id && l.date === date && l.time === time);
      slots.push({ med, time, log });
    }
  }
  return slots.sort((a, b) => a.time.localeCompare(b.time) || a.med.name.localeCompare(b.med.name));
}

/** Member whose turn it is to visit in the week containing `date`. */
export function visitorForWeek(state: AppState, date: string = dateKey()): Member | undefined {
  const order = state.visitOrder.filter((id) => state.members.some((m) => m.id === id));
  if (order.length === 0) return undefined;
  const n = order.length;
  const i = (((weekIndex(date) - state.visitAnchor) % n) + n) % n;
  return memberById(state, order[i]);
}

export function sortedEvents(state: AppState): CalEvent[] {
  return state.events.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}
