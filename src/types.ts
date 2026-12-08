export type ID = string;

export type Lang = 'ar' | 'en';
export type ThemePref = 'system' | 'light' | 'dark';

/** personal: one person keeping their own reminders. family: a group caring for someone. */
export type Mode = 'personal' | 'family';

/** member: a person using the app (helper / sibling / yourself). care: someone being cared for. */
export type MemberRole = 'member' | 'care';

export interface Member {
  id: ID;
  name: string;
  role: MemberRole;
  color: string;
}

export interface Medication {
  id: ID;
  name: string;
  dose: string;
  times: string[]; // "HH:MM", 24h
  notes: string;
  active: boolean;
}

/** One confirmed dose: medication `medId` at `time` on `date`. */
export interface DoseLog {
  id: ID;
  medId: ID;
  date: string; // YYYY-MM-DD (local)
  time: string; // HH:MM, the scheduled slot
  givenBy: ID | null;
  givenAt: string; // ISO timestamp
}

export type EventKind = 'appointment' | 'exam' | 'reminder' | 'other';

/** Anything on a date and time: a hospital visit, an exam, a bill, a meeting. */
export interface CalEvent {
  id: ID;
  kind: EventKind;
  title: string;
  place: string;
  who: string; // doctor, teacher, contact…
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  companionId: ID | null; // family mode: who goes along
  notes: string;
  /** Minutes before the event to send a notification (0 = at the time). */
  remind: number[];
}

export interface Doc {
  id: ID;
  title: string;
  date: string; // YYYY-MM-DD
  notes: string;
  imageUri: string | null;
  addedBy: ID | null;
}

export type TaskKind = 'task' | 'need';

export interface Task {
  id: ID;
  kind: TaskKind; // a to-do, or something to buy / bring
  title: string;
  dueDate: string | null; // YYYY-MM-DD
  assignedTo: ID | null;
  done: boolean;
  doneBy: ID | null;
  doneAt: string | null;
}

export interface Settings {
  lang: Lang | null; // null = follow the phone
  theme: ThemePref;
  notifications: boolean;
}

export interface AppState {
  version: 2;
  mode: Mode | null; // null until first-time setup is done
  members: Member[];
  /** The person using this device. */
  meId: ID | null;
  medications: Medication[];
  doseLogs: DoseLog[];
  events: CalEvent[];
  docs: Doc[];
  tasks: Task[];
  /** family mode: order of members in the weekly visit rotation. */
  visitOrder: ID[];
  /** Week index (see dates.weekIndex) in which visitOrder[0] visits. */
  visitAnchor: number;
  settings: Settings;
}

export const defaultSettings: Settings = { lang: null, theme: 'system', notifications: true };

export const emptyState: AppState = {
  version: 2,
  mode: null,
  members: [],
  meId: null,
  medications: [],
  doseLogs: [],
  events: [],
  docs: [],
  tasks: [],
  visitOrder: [],
  visitAnchor: 0,
  settings: defaultSettings,
};
