import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  EggLogDoc,
  EggPeriodType,
  ExpenseCategory,
  ExpenseDoc,
  FarmDoc,
  MortalityLogDoc,
  SCHEMA_LIMITS,
  VaccineDoc,
  VaccineStatus,
} from '../types';
import { auth, db, deriveFarmId, handleFirestoreError, OperationType } from './firebase';
import {
  DEFAULT_SEED_EXPENSES,
  DEFAULT_SEED_MORTALITY,
  DEFAULT_SEED_VACCINES,
  generateLayerVaccinesForArrival,
} from './poultryStandards';

function clampString(val: string, max: number): string {
  // Strip ASCII control characters before trimming and clamping
  return val.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, max);
}

function clampFiniteInt(val: number, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function clampFiniteNumber(val: number, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function requireVerifiedUser() {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with Google first.');
  if (!user.emailVerified) {
    throw new Error('Please verify your Google account email before accessing farm records.');
  }
  return user;
}

const WEAK_PINS = new Set([
  '123456',
  '654321',
  '12345678',
  '012345',
  '111222',
  'password',
  'kukutrack',
]);

export function validateNewPinStrength(rawPin: string): string | null {
  const trimmed = rawPin.trim();
  if (trimmed.length < 6) {
    return 'Secret PIN must be at least 6 characters for new flocks.';
  }
  if (/^(.)\1+$/.test(trimmed) || WEAK_PINS.has(trimmed.toLowerCase())) {
    return 'Choose a less predictable Secret PIN (avoid repeated digits or 123456).';
  }
  return null;
}

function makeDocId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '')}`;
  }
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${Date.now()}_${hex}`;
}

let failedJoinAttempts = 0;
let joinBlockedUntilMs = 0;

export async function createFarmWithSeed(params: {
  farmName: string;
  pin: string;
  arrivalDate: string;
  initialChicks: number;
  currentLiveChicks: number;
  trayPriceKes: number;
  seedWithNov4Flock: boolean;
  chicksCostKes?: number;
  existingFarmIds?: string[];
}): Promise<string> {
  const user = requireVerifiedUser();

  const safeName = clampString(params.farmName, SCHEMA_LIMITS.farmNameMax);
  if (!safeName) throw new Error('Flock or farm name is required.');
  const pinIssue = validateNewPinStrength(params.pin);
  if (pinIssue) throw new Error(pinIssue);

  const farmId = await deriveFarmId(safeName, params.pin);
  if (params.existingFarmIds && params.existingFarmIds.includes(farmId)) {
    throw new Error(
      'You already have a flock with that exact name and PIN. Choose a different flock name (for example, Batch 2).'
    );
  }
  const farmRef = doc(db, 'farms', farmId);

  const safeInitial = clampFiniteInt(params.initialChicks, 1, 50000, 300);
  const safeLive = clampFiniteInt(params.currentLiveChicks, 0, safeInitial, safeInitial);
  const safeTrayPrice = clampFiniteNumber(params.trayPriceKes, 0, 5000, 0);
  const safeArrival = SCHEMA_LIMITS.datePattern.test(params.arrivalDate)
    ? params.arrivalDate
    : new Date().toISOString().slice(0, 10);

  try {
    await setDoc(farmRef, {
      name: safeName,
      arrivalDate: safeArrival,
      initialChicks: safeInitial,
      currentLiveChicks: safeLive,
      breed: 'commercial_layers',
      trayPriceKes: safeTrayPrice,
      ownerUid: user.uid,
      memberUids: [user.uid],
      inviteLocked: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : '';
    if (msg.includes('permission')) {
      throw new Error(
        'A farm with that exact Name and PIN already exists. Use a unique Farm Name and PIN, or switch to Join Existing Farm.'
      );
    }
    handleFirestoreError(error, OperationType.CREATE, `farms/${farmId}`);
  }

  if (params.seedWithNov4Flock) {
    const batch = writeBatch(db);

    for (const exp of DEFAULT_SEED_EXPENSES) {
      const expRef = doc(db, 'farms', farmId, 'expenses', makeDocId('exp'));
      batch.set(expRef, {
        category: exp.category,
        title: clampString(exp.title, SCHEMA_LIMITS.titleMax),
        amountKes: exp.amountKes,
        quantityLabel: clampString(exp.quantityLabel, SCHEMA_LIMITS.quantityLabelMax),
        date: exp.date,
        notes: clampString(exp.notes, SCHEMA_LIMITS.notesMax),
        needsCostReview: exp.needsCostReview,
        createdByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const mort of DEFAULT_SEED_MORTALITY) {
      const mortRef = doc(db, 'farms', farmId, 'mortalityLogs', makeDocId('mort'));
      batch.set(mortRef, {
        date: mort.date,
        countDied: mort.countDied,
        reason: clampString(mort.reason, SCHEMA_LIMITS.reasonMax),
        createdByUid: user.uid,
        createdAt: serverTimestamp(),
      });
    }

    for (const vax of DEFAULT_SEED_VACCINES) {
      const vaxRef = doc(db, 'farms', farmId, 'vaccines', `vax_${vax.orderIndex}`);
      batch.set(vaxRef, {
        orderIndex: vax.orderIndex,
        name: clampString(vax.name, SCHEMA_LIMITS.titleMax),
        stageLabel: clampString(vax.stageLabel, SCHEMA_LIMITS.stageLabelMax),
        scheduledDate: vax.scheduledDate,
        status: vax.status,
        costKes: vax.costKes,
        method: clampString(vax.method, SCHEMA_LIMITS.methodMax),
        completedDate: vax.completedDate,
        notes: clampString(vax.notes, SCHEMA_LIMITS.notesMax),
        createdByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `farms/${farmId}/seed`);
    }
  } else {
    const batch = writeBatch(db);
    const safeChicksCost = Math.max(0, Math.min(10000000, Number(params.chicksCostKes) || 0));

    if (safeChicksCost > 0) {
      const expRef = doc(db, 'farms', farmId, 'expenses', makeDocId('exp'));
      batch.set(expRef, {
        category: 'chicks',
        title: clampString(`${safeInitial} Layer Chicks`, SCHEMA_LIMITS.titleMax),
        amountKes: safeChicksCost,
        quantityLabel: clampString(`${safeInitial} chicks`, SCHEMA_LIMITS.quantityLabelMax),
        date: safeArrival,
        notes: clampString(`Initial purchase of ${safeInitial} layer chicks`, SCHEMA_LIMITS.notesMax),
        needsCostReview: false,
        createdByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const flockVaccines = generateLayerVaccinesForArrival(safeArrival);
    for (const vax of flockVaccines) {
      const vaxRef = doc(db, 'farms', farmId, 'vaccines', `vax_${vax.orderIndex}`);
      batch.set(vaxRef, {
        orderIndex: vax.orderIndex,
        name: clampString(vax.name, SCHEMA_LIMITS.titleMax),
        stageLabel: clampString(vax.stageLabel, SCHEMA_LIMITS.stageLabelMax),
        scheduledDate: vax.scheduledDate,
        status: vax.status,
        costKes: vax.costKes,
        method: clampString(vax.method, SCHEMA_LIMITS.methodMax),
        completedDate: vax.completedDate,
        notes: clampString(vax.notes, SCHEMA_LIMITS.notesMax),
        createdByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `farms/${farmId}/flockInit`);
    }
  }

  return farmId;
}

export async function joinFarmByPin(farmName: string, pin: string): Promise<string> {
  const user = requireVerifiedUser();

  const nowMs = Date.now();
  if (nowMs < joinBlockedUntilMs) {
    const secs = Math.max(1, Math.ceil((joinBlockedUntilMs - nowMs) / 1000));
    throw new Error(`Too many wrong PIN attempts. Wait ${secs} second(s) and try again.`);
  }

  const safeName = clampString(farmName, SCHEMA_LIMITS.farmNameMax);
  if (!safeName || pin.trim().length < 4) {
    throw new Error('Enter both the Farm Name and Secret PIN (at least 4 characters).');
  }

  const farmId = await deriveFarmId(safeName, pin);
  const farmRef = doc(db, 'farms', farmId);

  try {
    const existingSnap = await getDoc(farmRef);
    if (existingSnap.exists()) {
      failedJoinAttempts = 0;
      joinBlockedUntilMs = 0;
      return farmId;
    }
    throw new Error('No farm found with that Farm Name and PIN.');
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (msg.includes('no farm found')) {
      failedJoinAttempts += 1;
      if (failedJoinAttempts >= 3) {
        const waitMs = Math.min(30000, 2000 * 2 ** (failedJoinAttempts - 3));
        joinBlockedUntilMs = Date.now() + waitMs;
      }
      throw err;
    }
    // Non-members get permission-denied on getDoc; try atomic join via arrayUnion
    try {
      await updateDoc(farmRef, {
        memberUids: arrayUnion(user.uid),
        updatedAt: serverTimestamp(),
      });
      failedJoinAttempts = 0;
      joinBlockedUntilMs = 0;
      return farmId;
    } catch (joinErr) {
      failedJoinAttempts += 1;
      if (failedJoinAttempts >= 3) {
        const waitMs = Math.min(30000, 2000 * 2 ** (failedJoinAttempts - 3));
        joinBlockedUntilMs = Date.now() + waitMs;
      }
      const joinMsg = joinErr instanceof Error ? joinErr.message.toLowerCase() : '';
      if (joinMsg.includes('not-found') || joinMsg.includes('no document to update')) {
        throw new Error('No farm found. Check the Farm Name and Secret PIN with the farm owner.');
      }
      if (joinMsg.includes('permission')) {
        throw new Error(
          'Could not join: either the Farm Name/PIN is wrong, or the farm owner locked new joins.'
        );
      }
      throw new Error('Could not connect to farm. Please check your internet and try again.');
    }
  }
}

export async function addOrUpdateExpense(
  farmId: string,
  payload: {
    id?: string;
    category: ExpenseCategory;
    title: string;
    amountKes: number;
    quantityLabel: string;
    date: string;
    notes: string;
    needsCostReview?: boolean;
  }
): Promise<void> {
  const user = requireVerifiedUser();

  const safeTitle = clampString(payload.title, SCHEMA_LIMITS.titleMax) || 'Farm Cost';
  const safeQty = clampString(payload.quantityLabel, SCHEMA_LIMITS.quantityLabelMax);
  const safeNotes = clampString(payload.notes, SCHEMA_LIMITS.notesMax);
  const safeAmount = clampFiniteNumber(payload.amountKes, 0, 10000000, 0);
  const safeDate = SCHEMA_LIMITS.datePattern.test(payload.date)
    ? payload.date
    : new Date().toISOString().slice(0, 10);

  if (payload.id) {
    const ref = doc(db, 'farms', farmId, 'expenses', payload.id);
    try {
      await updateDoc(ref, {
        category: payload.category,
        title: safeTitle,
        amountKes: safeAmount,
        quantityLabel: safeQty,
        date: safeDate,
        notes: safeNotes,
        needsCostReview: payload.needsCostReview ?? false,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `farms/${farmId}/expenses/${payload.id}`);
    }
  } else {
    const newId = makeDocId('exp');
    const ref = doc(db, 'farms', farmId, 'expenses', newId);
    try {
      await setDoc(ref, {
        category: payload.category,
        title: safeTitle,
        amountKes: safeAmount,
        quantityLabel: safeQty,
        date: safeDate,
        notes: safeNotes,
        needsCostReview: payload.needsCostReview ?? false,
        createdByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `farms/${farmId}/expenses/${newId}`);
    }
  }
}

export async function deleteExpense(farmId: string, expenseId: string): Promise<void> {
  requireVerifiedUser();
  const ref = doc(db, 'farms', farmId, 'expenses', expenseId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `farms/${farmId}/expenses/${expenseId}`);
  }
}

export async function recordMortality(
  farm: FarmDoc,
  payload: { date: string; countDied: number; reason: string }
): Promise<void> {
  const user = requireVerifiedUser();
  if (farm.currentLiveChicks <= 0) {
    throw new Error('No live birds remaining to record a loss.');
  }
  if (!Number.isFinite(payload.countDied) || payload.countDied < 1) {
    throw new Error('Enter a valid number of chicks.');
  }

  const safeCount = clampFiniteInt(payload.countDied, 1, farm.currentLiveChicks, 1);
  const newLive = Math.max(0, farm.currentLiveChicks - safeCount);
  const safeReason = clampString(payload.reason, SCHEMA_LIMITS.reasonMax) || 'Unspecified cause';
  const safeDate = SCHEMA_LIMITS.datePattern.test(payload.date)
    ? payload.date
    : new Date().toISOString().slice(0, 10);

  const logId = makeDocId('mort');
  const logRef = doc(db, 'farms', farm.id, 'mortalityLogs', logId);
  const farmRef = doc(db, 'farms', farm.id);

  const batch = writeBatch(db);
  batch.set(logRef, {
    date: safeDate,
    countDied: safeCount,
    reason: safeReason,
    createdByUid: user.uid,
    createdAt: serverTimestamp(),
  });
  batch.update(farmRef, {
    currentLiveChicks: newLive,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `farms/${farm.id}/mortalityLogs/${logId}`);
  }
}

export async function deleteMortalityLog(
  farm: FarmDoc,
  log: MortalityLogDoc
): Promise<void> {
  requireVerifiedUser();
  const safeDied = clampFiniteInt(log.countDied, 0, farm.initialChicks, 0);
  const logRef = doc(db, 'farms', farm.id, 'mortalityLogs', log.id);
  const farmRef = doc(db, 'farms', farm.id);
  const restoredLive = Math.min(farm.initialChicks, farm.currentLiveChicks + safeDied);

  const batch = writeBatch(db);
  batch.delete(logRef);
  batch.update(farmRef, {
    currentLiveChicks: restoredLive,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `farms/${farm.id}/mortalityLogs/${log.id}`);
  }
}

export async function completeVaccineAndLogCost(
  farmId: string,
  vaccine: VaccineDoc,
  completedDate: string,
  costKes: number,
  notes: string
): Promise<void> {
  const user = requireVerifiedUser();

  const safeCost = clampFiniteNumber(costKes, 0, 1000000, 0);
  const safeDate = SCHEMA_LIMITS.datePattern.test(completedDate)
    ? completedDate
    : new Date().toISOString().slice(0, 10);
  const safeNotes = clampString(notes, SCHEMA_LIMITS.notesMax);

  const vaxRef = doc(db, 'farms', farmId, 'vaccines', vaccine.id);
  const batch = writeBatch(db);

  batch.update(vaxRef, {
    status: 'completed' as VaccineStatus,
    completedDate: safeDate,
    costKes: safeCost,
    notes: safeNotes,
    updatedAt: serverTimestamp(),
  });

  if (safeCost > 0) {
    const expRef = doc(db, 'farms', farmId, 'expenses', makeDocId('exp'));
    batch.set(expRef, {
      category: 'vaccine',
      title: clampString(vaccine.name, SCHEMA_LIMITS.titleMax),
      amountKes: safeCost,
      quantityLabel: clampString(vaccine.method, SCHEMA_LIMITS.quantityLabelMax),
      date: safeDate,
      notes: safeNotes || 'Logged from vaccine schedule',
      needsCostReview: false,
      createdByUid: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `farms/${farmId}/vaccines/${vaccine.id}`);
  }
}

export async function addCustomVaccine(
  farmId: string,
  payload: {
    orderIndex: number;
    name: string;
    stageLabel: string;
    scheduledDate: string;
    method: string;
    notes: string;
  }
): Promise<void> {
  const user = requireVerifiedUser();

  const vaxId = makeDocId('vax');
  const vaxRef = doc(db, 'farms', farmId, 'vaccines', vaxId);
  const safeScheduledDate = SCHEMA_LIMITS.datePattern.test(payload.scheduledDate)
    ? payload.scheduledDate
    : new Date().toISOString().slice(0, 10);

  try {
    await setDoc(vaxRef, {
      orderIndex: clampFiniteInt(payload.orderIndex, 1, 30, 1),
      name: clampString(payload.name, SCHEMA_LIMITS.titleMax) || 'Vaccine',
      stageLabel: clampString(payload.stageLabel, SCHEMA_LIMITS.stageLabelMax) || 'Scheduled',
      scheduledDate: safeScheduledDate,
      status: 'upcoming',
      costKes: 0,
      method: clampString(payload.method, SCHEMA_LIMITS.methodMax) || 'Drinking water',
      completedDate: '',
      notes: clampString(payload.notes, SCHEMA_LIMITS.notesMax),
      createdByUid: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `farms/${farmId}/vaccines/${vaxId}`);
  }
}

export async function addOrUpdateEggLog(
  farmId: string,
  payload: {
    id?: string;
    date: string;
    periodType: EggPeriodType;
    traysCount: number;
    looseEggs: number;
    pricePerTrayKes: number;
    notes: string;
  }
): Promise<void> {
  const user = requireVerifiedUser();

  const trays = clampFiniteInt(payload.traysCount, 0, 5000, 0);
  const loose = clampFiniteInt(payload.looseEggs, 0, 29, 0);
  if (trays === 0 && loose === 0) {
    throw new Error('Enter at least 1 tray or loose eggs.');
  }
  const price = clampFiniteNumber(payload.pricePerTrayKes, 0, 5000, 0);
  const totalIncomeKes = Math.round((trays + loose / 30) * price);
  const safeNotes = clampString(payload.notes, SCHEMA_LIMITS.eggNotesMax);
  const safeDate = SCHEMA_LIMITS.datePattern.test(payload.date)
    ? payload.date
    : new Date().toISOString().slice(0, 10);

  if (payload.id) {
    const ref = doc(db, 'farms', farmId, 'eggLogs', payload.id);
    try {
      await updateDoc(ref, {
        date: safeDate,
        periodType: payload.periodType,
        traysCount: trays,
        looseEggs: loose,
        pricePerTrayKes: price,
        totalIncomeKes,
        notes: safeNotes,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `farms/${farmId}/eggLogs/${payload.id}`);
    }
  } else {
    const logId = makeDocId('egg');
    const ref = doc(db, 'farms', farmId, 'eggLogs', logId);
    try {
      await setDoc(ref, {
        date: safeDate,
        periodType: payload.periodType,
        traysCount: trays,
        looseEggs: loose,
        pricePerTrayKes: price,
        totalIncomeKes,
        notes: safeNotes,
        createdByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `farms/${farmId}/eggLogs/${logId}`);
    }
  }
}

export async function deleteEggLog(farmId: string, eggLogId: string): Promise<void> {
  requireVerifiedUser();
  const ref = doc(db, 'farms', farmId, 'eggLogs', eggLogId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `farms/${farmId}/eggLogs/${eggLogId}`);
  }
}

export async function updateFarmSettings(
  farmId: string,
  updates: Partial<
    Pick<
      FarmDoc,
      'name' | 'arrivalDate' | 'initialChicks' | 'currentLiveChicks' | 'trayPriceKes' | 'inviteLocked'
    >
  >
): Promise<void> {
  requireVerifiedUser();
  const ref = doc(db, 'farms', farmId);
  const cleanPayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.name !== undefined) {
    cleanPayload.name = clampString(updates.name, SCHEMA_LIMITS.farmNameMax) || 'My Poultry Farm';
  }
  if (updates.arrivalDate !== undefined && SCHEMA_LIMITS.datePattern.test(updates.arrivalDate)) {
    cleanPayload.arrivalDate = updates.arrivalDate;
  }
  if (updates.initialChicks !== undefined) {
    cleanPayload.initialChicks = clampFiniteInt(updates.initialChicks, 1, 50000, 1);
  }
  if (updates.currentLiveChicks !== undefined) {
    const maxLive =
      typeof cleanPayload.initialChicks === 'number' ? cleanPayload.initialChicks : 50000;
    cleanPayload.currentLiveChicks = clampFiniteInt(updates.currentLiveChicks, 0, maxLive, 0);
  }
  if (updates.trayPriceKes !== undefined) {
    cleanPayload.trayPriceKes = clampFiniteNumber(updates.trayPriceKes, 0, 5000, 0);
  }
  if (updates.inviteLocked !== undefined) {
    cleanPayload.inviteLocked = Boolean(updates.inviteLocked);
  }

  try {
    await updateDoc(ref, cleanPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `farms/${farmId}`);
  }
}

const OLD_SEED_FEED_AMOUNTS: Record<string, number[]> = {
  '2026-11-18': [4600],
  '2026-12-08': [0],
};

const OLD_SEED_VACCINE_AMOUNTS: Record<string, number[]> = {
  '2026-11-06': [500],
  '2026-11-16': [550],
  '2026-11-24': [550],
  '2026-12-02': [350],
};

function findMatchingExpense(
  expenses: ExpenseDoc[],
  seed: (typeof DEFAULT_SEED_EXPENSES)[number]
): ExpenseDoc | undefined {
  if (seed.category === 'chicks') {
    return expenses.find(
      (e) =>
        (e.category === 'chicks' || e.category === 'extra') &&
        e.title.toLowerCase().includes('chick')
    );
  }

  if (seed.category === 'extra') {
    const seedTitle = seed.title.toLowerCase();
    if (seedTitle.includes('charcoal')) {
      return expenses.find(
        (e) => e.category === 'extra' && e.title.toLowerCase().includes('charcoal')
      );
    }
    if (seedTitle.includes('transport') || seedTitle.includes('misc')) {
      return expenses.find(
        (e) =>
          e.category === 'extra' &&
          (e.title.toLowerCase().includes('transport') || e.title.toLowerCase().includes('misc'))
      );
    }
  }

  const byCategoryAndDate = expenses.find(
    (e) => e.category === seed.category && e.date === seed.date
  );
  if (byCategoryAndDate) return byCategoryAndDate;

  if (seed.category === 'medicine' && seed.title.toLowerCase().includes('multivitamin')) {
    return expenses.find(
      (e) => e.category === 'medicine' && e.title.toLowerCase().includes('multivitamin')
    );
  }
  return undefined;
}

export function needsDec10CostSync(
  farm: FarmDoc,
  expenses: ExpenseDoc[],
  vaccines: VaccineDoc[]
): boolean {
  const isTargetFlock =
    farm.arrivalDate === '2026-11-04' ||
    farm.name.trim().toLowerCase().includes("mary's farm");
  if (!isTargetFlock) {
    return false;
  }

  for (const seed of DEFAULT_SEED_EXPENSES) {
    const match = findMatchingExpense(expenses, seed);
    if (!match) return true;
    if (seed.category === 'feed') {
      const oldList = OLD_SEED_FEED_AMOUNTS[seed.date] || [];
      if (oldList.includes(match.amountKes) || match.needsCostReview) return true;
    }
    if (seed.category === 'vaccine') {
      const oldList = OLD_SEED_VACCINE_AMOUNTS[seed.date] || [];
      if (oldList.includes(match.amountKes)) return true;
    }
    if (seed.category === 'chicks' && match.category !== 'chicks') {
      return true;
    }
    if (
      seed.category === 'extra' &&
      seed.title.toLowerCase().includes('charcoal') &&
      match.date === '2026-12-10'
    ) {
      return true;
    }
  }

  for (const seedVax of DEFAULT_SEED_VACCINES.slice(0, 4)) {
    const matchVax = vaccines.find((v) => v.orderIndex === seedVax.orderIndex);
    if (matchVax && matchVax.costKes !== seedVax.costKes) {
      return true;
    }
  }

  return false;
}

export async function syncNov4Dec10Costs(
  farmId: string,
  currentExpenses: ExpenseDoc[],
  currentVaccines: VaccineDoc[]
): Promise<number> {
  const user = auth.currentUser;
  if (!user) throw new Error('Not signed in');

  const batch = writeBatch(db);
  let changesCount = 0;

  for (const seed of DEFAULT_SEED_EXPENSES) {
    const match = findMatchingExpense(currentExpenses, seed);
    if (!match) {
      const expRef = doc(db, 'farms', farmId, 'expenses', makeDocId('exp'));
      batch.set(expRef, {
        category: seed.category,
        title: clampString(seed.title, SCHEMA_LIMITS.titleMax),
        amountKes: seed.amountKes,
        quantityLabel: clampString(seed.quantityLabel, SCHEMA_LIMITS.quantityLabelMax),
        date: seed.date,
        notes: clampString(seed.notes, SCHEMA_LIMITS.notesMax),
        needsCostReview: false,
        createdByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      changesCount += 1;
      continue;
    }

    if (seed.category === 'feed') {
      const oldList = OLD_SEED_FEED_AMOUNTS[seed.date] || [];
      if (oldList.includes(match.amountKes) || match.needsCostReview) {
        const expRef = doc(db, 'farms', farmId, 'expenses', match.id);
        batch.update(expRef, {
          category: seed.category,
          title: clampString(seed.title, SCHEMA_LIMITS.titleMax),
          amountKes: seed.amountKes,
          quantityLabel: clampString(seed.quantityLabel, SCHEMA_LIMITS.quantityLabelMax),
          date: seed.date,
          notes: clampString(seed.notes, SCHEMA_LIMITS.notesMax),
          needsCostReview: false,
          updatedAt: serverTimestamp(),
        });
        changesCount += 1;
      }
    } else if (seed.category === 'vaccine') {
      const oldList = OLD_SEED_VACCINE_AMOUNTS[seed.date] || [];
      if (oldList.includes(match.amountKes)) {
        const expRef = doc(db, 'farms', farmId, 'expenses', match.id);
        batch.update(expRef, {
          category: seed.category,
          title: clampString(seed.title, SCHEMA_LIMITS.titleMax),
          amountKes: seed.amountKes,
          quantityLabel: clampString(seed.quantityLabel, SCHEMA_LIMITS.quantityLabelMax),
          date: seed.date,
          notes: clampString(seed.notes, SCHEMA_LIMITS.notesMax),
          needsCostReview: false,
          updatedAt: serverTimestamp(),
        });
        changesCount += 1;
      }
    } else if (seed.category === 'chicks' && match.category !== 'chicks') {
      const expRef = doc(db, 'farms', farmId, 'expenses', match.id);
      batch.update(expRef, {
        category: 'chicks',
        updatedAt: serverTimestamp(),
      });
      changesCount += 1;
    } else if (
      seed.category === 'extra' &&
      seed.title.toLowerCase().includes('charcoal') &&
      match.date === '2026-12-10'
    ) {
      const expRef = doc(db, 'farms', farmId, 'expenses', match.id);
      batch.update(expRef, {
        date: '2026-11-04',
        updatedAt: serverTimestamp(),
      });
      changesCount += 1;
    }
  }

  if (currentVaccines.length === 0) {
    for (const seedVax of DEFAULT_SEED_VACCINES) {
      const vaxRef = doc(db, 'farms', farmId, 'vaccines', `vax_${seedVax.orderIndex}`);
      batch.set(vaxRef, {
        orderIndex: seedVax.orderIndex,
        name: clampString(seedVax.name, SCHEMA_LIMITS.titleMax),
        stageLabel: clampString(seedVax.stageLabel, SCHEMA_LIMITS.stageLabelMax),
        scheduledDate: seedVax.scheduledDate,
        status: seedVax.status,
        costKes: seedVax.costKes,
        method: clampString(seedVax.method, SCHEMA_LIMITS.methodMax),
        completedDate: seedVax.completedDate,
        notes: clampString(seedVax.notes, SCHEMA_LIMITS.notesMax),
        createdByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      changesCount += 1;
    }
  } else {
    for (const seedVax of DEFAULT_SEED_VACCINES.slice(0, 4)) {
      const matchVax = currentVaccines.find((v) => v.orderIndex === seedVax.orderIndex);
      if (matchVax && matchVax.costKes !== seedVax.costKes) {
        const vaxRef = doc(db, 'farms', farmId, 'vaccines', matchVax.id);
        batch.update(vaxRef, {
          costKes: seedVax.costKes,
          updatedAt: serverTimestamp(),
        });
        changesCount += 1;
      }
    }
  }

  if (changesCount > 0) {
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `farms/${farmId}/syncDec10`);
    }
  }

  return changesCount;
}

export type { ExpenseDoc };
