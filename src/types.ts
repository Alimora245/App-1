export type ID = string;

export type MemberRole = 'sibling' | 'parent';

export interface Member {
  id: ID;
  name: string;
  role: MemberRole;
  color: string;
}

export interface Medication {
  id: ID;
  name: string;
  dose: string; // e.g. "حبة واحدة" or "5 مل"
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
  givenBy: ID;
  givenAt: string; // ISO timestamp
}

export interface Appointment {
  id: ID;
  title: string;
  place: string;
  doctor: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  companionId: ID | null; // sibling who goes with the parent
  notes: string;
}

export interface Report {
  id: ID;
  title: string;
  date: string; // YYYY-MM-DD
  notes: string;
  imageUri: string | null;
  addedBy: ID | null;
}

export interface Task {
  id: ID;
  title: string;
  dueDate: string | null; // YYYY-MM-DD
  assignedTo: ID | null;
  done: boolean;
  doneBy: ID | null;
  doneAt: string | null;
}

export interface AppState {
  version: 1;
  members: Member[];
  /** The family member using this device. */
  meId: ID | null;
  medications: Medication[];
  doseLogs: DoseLog[];
  appointments: Appointment[];
  reports: Report[];
  tasks: Task[];
  /** Order of siblings in the weekly visit rotation. */
  visitOrder: ID[];
  /** Week index (see dates.weekIndex) in which visitOrder[0] visits. */
  visitAnchor: number;
}

export const emptyState: AppState = {
  version: 1,
  members: [],
  meId: null,
  medications: [],
  doseLogs: [],
  appointments: [],
  reports: [],
  tasks: [],
  visitOrder: [],
  visitAnchor: 0,
};
