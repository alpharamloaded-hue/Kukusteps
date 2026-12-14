import { Timestamp } from 'firebase/firestore';

export type ExpenseCategory = 'chicks' | 'feed' | 'vaccine' | 'medicine' | 'extra';
export type VaccineStatus = 'completed' | 'upcoming';
export type EggPeriodType = 'daily' | 'weekly';
export type AppTab = 'home' | 'costs' | 'feed' | 'eggs' | 'calendar';
export type ConflictTargetType = 'expense' | 'eggLog' | 'vaccine' | 'farm';

export const SCHEMA_LIMITS = {
  farmNameMax: 80,
  titleMax: 120,
  quantityLabelMax: 60,
  notesMax: 250,
  eggNotesMax: 200,
  reasonMax: 160,
  stageLabelMax: 80,
  methodMax: 80,
  actorNameMax: 80,
  summaryTextMax: 200,
  datePattern: /^\d{4}-\d{2}-\d{2}$/,
} as const;

export interface FarmDoc {
  id: string;
  name: string;
  arrivalDate: string;
  initialChicks: number;
  currentLiveChicks: number;
  breed: 'commercial_layers';
  trayPriceKes: number;
  ownerUid: string;
  memberUids: string[];
  inviteLocked: boolean;
  editVersion?: number;
  clientEditedAtMs?: number;
  lastEditedByUid?: string;
  lastEditedByName?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ExpenseDoc {
  id: string;
  category: ExpenseCategory;
  title: string;
  amountKes: number;
  quantityLabel: string;
  date: string;
  notes: string;
  needsCostReview: boolean;
  createdByUid: string;
  editVersion?: number;
  clientEditedAtMs?: number;
  lastEditedByUid?: string;
  lastEditedByName?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MortalityLogDoc {
  id: string;
  date: string;
  countDied: number;
  reason: string;
  createdByUid: string;
  createdAt?: Timestamp;
}

export interface VaccineDoc {
  id: string;
  orderIndex: number;
  name: string;
  stageLabel: string;
  scheduledDate: string;
  status: VaccineStatus;
  costKes: number;
  method: string;
  completedDate: string;
  notes: string;
  createdByUid: string;
  editVersion?: number;
  clientEditedAtMs?: number;
  lastEditedByUid?: string;
  lastEditedByName?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface EggLogDoc {
  id: string;
  date: string;
  periodType: EggPeriodType;
  traysCount: number;
  looseEggs: number;
  pricePerTrayKes: number;
  totalIncomeKes: number;
  notes: string;
  createdByUid: string;
  editVersion?: number;
  clientEditedAtMs?: number;
  lastEditedByUid?: string;
  lastEditedByName?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SyncEventDoc {
  id: string;
  targetType: ConflictTargetType;
  targetId: string;
  targetTitle: string;
  baseVersion: number;
  clientEditedAtMs: number;
  actorUid: string;
  actorName: string;
  summaryText: string;
  restoreAmountKes: number;
  restoreCount: number;
  restoreExtraCount: number;
  restoreDate: string;
  restoreLabel: string;
  restoreCategory: string;
  restoreNotes: string;
  resolvedAtMs: number;
  resolvedByUid: string;
  createdAt?: Timestamp;
}

export interface SyncConflictGroup {
  key: string;
  targetType: ConflictTargetType;
  targetId: string;
  targetTitle: string;
  newest: SyncEventDoc;
  earlier: SyncEventDoc;
  allEvents: SyncEventDoc[];
}
