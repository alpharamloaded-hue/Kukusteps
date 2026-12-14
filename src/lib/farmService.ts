import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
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
  SyncConflictGroup,
  SyncEventDoc,
  VaccineDoc,
  VaccineStatus,
} from '../types';
import {
  auth,
  db,
  deriveFarmId,
  deriveInviteHash,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { formatDateShort, formatKes, generateLayerVaccinesForArrival } from './poultryStandards';

function getActorLabel(user: { displayName: string | null; email: string | null }): string {
  const raw = user.displayName || user.email?.split('@')[0] || 'Farm Partner';
  return clampString(raw, SCHEMA_LIMITS.actorNameMax) || 'Farm Partner';
}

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

async function requireVerifiedUserAsync() {
  if (!auth.currentUser && typeof auth.authStateReady === 'function') {
    await Promise.race([
      auth.authStateReady().catch(() => undefined),
      new Promise((resolve) => setTimeout(resolve, 1200)),
    ]);
  }
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Reconnect briefly to finish verifying your Google session, then try again.');
  }
  if (!user.emailVerified) {
    throw new Error('Please verify your Google account email before accessing farm records.');
  }
  return user;
}

// Firestore persistentLocalCache applies writes locally right away so onSnapshot updates
// immediately, while the returned Promise waits for server acknowledgement. Race against a
// short timeout so saving records offline or on WiFi with no internet completes smoothly.
async function awaitWithOfflineGrace<T>(
  promise: Promise<T>,
  operationType: OperationType,
  path: string,
  timeoutMs = 1500
): Promise<void> {
  let settled = false;
  const guarded = promise
    .then(() => {
      settled = true;
    })
    .catch((err) => {
      if (!settled) {
        settled = true;
        handleFirestoreError(err, operationType, path);
      } else {
        console.error(`Deferred Firestore ${operationType} failed at ${path}:`, err);
      }
    });

  await Promise.race([
    guarded,
    new Promise<void>((resolve) =>
      setTimeout(() => {
        settled = true;
        resolve();
      }, timeoutMs)
    ),
  ]);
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

function generateReadableInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let part1 = '';
  let part2 = '';
  for (let i = 0; i < 4; i += 1) {
    part1 += alphabet[bytes[i] % alphabet.length];
    part2 += alphabet[bytes[i + 4] % alphabet.length];
  }
  return `KT-${part1}-${part2}`;
}

function generateRandomInvitePin(): string {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  const sixDigits = 100000 + (bytes[0] % 900000);
  return String(sixDigits);
}

let failedJoinAttempts = 0;
let joinBlockedUntilMs = 0;

export async function createFarmWithSeed(params: {
  farmName: string;
  arrivalDate: string;
  initialChicks: number;
  currentLiveChicks: number;
  trayPriceKes: number;
  chicksCostKes?: number;
}): Promise<string> {
  const user = requireVerifiedUser();

  const safeName = clampString(params.farmName, SCHEMA_LIMITS.farmNameMax);
  if (!safeName) throw new Error('Flock or farm name is required.');

  // Every new farm gets an isolated random UUID and is strictly private (locked) by default.
  const farmId = makeDocId('farm');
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
      inviteLocked: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `farms/${farmId}`);
  }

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

  return farmId;
}

export async function createFarmInvite(
  farmId: string,
  customPin?: string
): Promise<{ inviteCode: string; pin: string }> {
  const user = requireVerifiedUser();
  const pin = customPin?.trim() ? customPin.trim() : generateRandomInvitePin();
  const pinIssue = validateNewPinStrength(pin);
  if (pinIssue) throw new Error(pinIssue);

  const inviteCode = generateReadableInviteCode();
  const inviteHash = await deriveInviteHash(inviteCode, pin);

  const farmRef = doc(db, 'farms', farmId);
  const inviteRef = doc(db, 'farmInvites', inviteHash);

  try {
    await updateDoc(farmRef, {
      inviteLocked: false,
      updatedAt: serverTimestamp(),
    });
    await setDoc(inviteRef, {
      farmId,
      ownerUid: user.uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `farmInvites/${inviteHash}`);
  }

  return { inviteCode, pin };
}

export async function joinFarmByPin(farmNameOrInviteCode: string, pin: string): Promise<string> {
  const user = requireVerifiedUser();

  const nowMs = Date.now();
  if (nowMs < joinBlockedUntilMs) {
    const secs = Math.max(1, Math.ceil((joinBlockedUntilMs - nowMs) / 1000));
    throw new Error(`Too many wrong attempts. Wait ${secs} second(s) and try again.`);
  }

  const safeInput = clampString(farmNameOrInviteCode, SCHEMA_LIMITS.farmNameMax);
  if (!safeInput || pin.trim().length < 4) {
    throw new Error('Enter the Farm Invite Code (or Farm Name) and Secret PIN.');
  }

  // 1. Check invite-hash lookup first (used for all isolated UUID farms)
  let resolvedFarmId: string | null = null;
  try {
    const inviteHash = await deriveInviteHash(safeInput, pin);
    const inviteSnap = await getDoc(doc(db, 'farmInvites', inviteHash));
    if (inviteSnap.exists()) {
      const inviteData = inviteSnap.data();
      if (typeof inviteData.farmId === 'string' && inviteData.farmId.length > 0) {
        resolvedFarmId = inviteData.farmId;
      }
    }
  } catch {
    // Ignore invite lookup miss and fallback to legacy farm ID derivation if applicable
  }

  // 2. Fallback to legacy deterministic farm ID (for farms created prior to UUID isolation)
  const targetFarmId = resolvedFarmId ?? (await deriveFarmId(safeInput, pin));
  const farmRef = doc(db, 'farms', targetFarmId);

  try {
    const existingSnap = await getDoc(farmRef);
    if (existingSnap.exists()) {
      failedJoinAttempts = 0;
      joinBlockedUntilMs = 0;
      return targetFarmId;
    }
    throw new Error('No farm found with that Invite Code / Name and PIN.');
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
      return targetFarmId;
    } catch (joinErr) {
      failedJoinAttempts += 1;
      if (failedJoinAttempts >= 3) {
        const waitMs = Math.min(30000, 2000 * 2 ** (failedJoinAttempts - 3));
        joinBlockedUntilMs = Date.now() + waitMs;
      }
      const joinMsg = joinErr instanceof Error ? joinErr.message.toLowerCase() : '';
      if (joinMsg.includes('not-found') || joinMsg.includes('no document to update')) {
        throw new Error('No farm found. Check the Invite Code and Secret PIN with the farm owner.');
      }
      if (joinMsg.includes('permission')) {
        throw new Error(
          'Could not join: either the Invite Code / PIN is wrong, or the farm owner has locked new joins.'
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
    baseVersion?: number;
    category: ExpenseCategory;
    title: string;
    amountKes: number;
    quantityLabel: string;
    date: string;
    notes: string;
    needsCostReview?: boolean;
  }
): Promise<void> {
  const user = await requireVerifiedUserAsync();
  const actorName = getActorLabel(user);
  const nowMs = Date.now();

  const safeTitle = clampString(payload.title, SCHEMA_LIMITS.titleMax) || 'Farm Cost';
  const safeQty = clampString(payload.quantityLabel, SCHEMA_LIMITS.quantityLabelMax);
  const safeNotes = clampString(payload.notes, SCHEMA_LIMITS.notesMax);
  const safeAmount = clampFiniteNumber(payload.amountKes, 0, 10000000, 0);
  const safeDate = SCHEMA_LIMITS.datePattern.test(payload.date)
    ? payload.date
    : new Date().toISOString().slice(0, 10);

  if (payload.id) {
    const ref = doc(db, 'farms', farmId, 'expenses', payload.id);
    const eventRef = doc(db, 'farms', farmId, 'syncConflicts', makeDocId('sync'));
    const baseVer = clampFiniteInt(payload.baseVersion ?? 1, 1, 1000000, 1);
    const summaryParts = [
      formatKes(safeAmount),
      safeQty || null,
      formatDateShort(safeDate),
    ].filter(Boolean);
    const summaryText = clampString(summaryParts.join(' · '), SCHEMA_LIMITS.summaryTextMax) || safeTitle;

    const batch = writeBatch(db);
    batch.update(ref, {
      category: payload.category,
      title: safeTitle,
      amountKes: safeAmount,
      quantityLabel: safeQty,
      date: safeDate,
      notes: safeNotes,
      needsCostReview: payload.needsCostReview ?? false,
      editVersion: increment(1),
      clientEditedAtMs: nowMs,
      lastEditedByUid: user.uid,
      lastEditedByName: actorName,
      updatedAt: serverTimestamp(),
    });
    batch.set(eventRef, {
      targetType: 'expense',
      targetId: payload.id,
      targetTitle: safeTitle,
      baseVersion: baseVer,
      clientEditedAtMs: nowMs,
      actorUid: user.uid,
      actorName,
      summaryText,
      restoreAmountKes: safeAmount,
      restoreCount: 0,
      restoreExtraCount: 0,
      restoreDate: safeDate,
      restoreLabel: safeQty,
      restoreCategory: payload.category,
      restoreNotes: safeNotes,
      resolvedAtMs: 0,
      resolvedByUid: '',
      createdAt: serverTimestamp(),
    });

    await awaitWithOfflineGrace(
      batch.commit(),
      OperationType.UPDATE,
      `farms/${farmId}/expenses/${payload.id}`
    );
  } else {
    const newId = makeDocId('exp');
    const ref = doc(db, 'farms', farmId, 'expenses', newId);
    await awaitWithOfflineGrace(
      setDoc(ref, {
        category: payload.category,
        title: safeTitle,
        amountKes: safeAmount,
        quantityLabel: safeQty,
        date: safeDate,
        notes: safeNotes,
        needsCostReview: payload.needsCostReview ?? false,
        createdByUid: user.uid,
        editVersion: 1,
        clientEditedAtMs: nowMs,
        lastEditedByUid: user.uid,
        lastEditedByName: actorName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
      OperationType.CREATE,
      `farms/${farmId}/expenses/${newId}`
    );
  }
}

export async function deleteExpense(farmId: string, expenseId: string): Promise<void> {
  await requireVerifiedUserAsync();
  const ref = doc(db, 'farms', farmId, 'expenses', expenseId);
  await awaitWithOfflineGrace(
    deleteDoc(ref),
    OperationType.DELETE,
    `farms/${farmId}/expenses/${expenseId}`
  );
}

export async function recordMortality(
  farm: FarmDoc,
  payload: { date: string; countDied: number; reason: string }
): Promise<void> {
  const user = await requireVerifiedUserAsync();
  if (farm.currentLiveChicks <= 0) {
    throw new Error('No live birds remaining to record a loss.');
  }
  if (!Number.isFinite(payload.countDied) || payload.countDied < 1) {
    throw new Error('Enter a valid number of chicks.');
  }

  const safeCount = clampFiniteInt(payload.countDied, 1, farm.currentLiveChicks, 1);
  const safeReason = clampString(payload.reason, SCHEMA_LIMITS.reasonMax) || 'Unspecified cause';
  const safeDate = SCHEMA_LIMITS.datePattern.test(payload.date)
    ? payload.date
    : new Date().toISOString().slice(0, 10);

  const logId = makeDocId('mort');
  const logRef = doc(db, 'farms', farm.id, 'mortalityLogs', logId);
  const farmRef = doc(db, 'farms', farm.id);

  // Use atomic increment(-safeCount) so simultaneous offline mortality logs from two
  // farm partners combine mathematically instead of overwriting each other's counts.
  const batch = writeBatch(db);
  batch.set(logRef, {
    date: safeDate,
    countDied: safeCount,
    reason: safeReason,
    createdByUid: user.uid,
    createdAt: serverTimestamp(),
  });
  batch.update(farmRef, {
    currentLiveChicks: increment(-safeCount),
    updatedAt: serverTimestamp(),
  });

  await awaitWithOfflineGrace(
    batch.commit(),
    OperationType.WRITE,
    `farms/${farm.id}/mortalityLogs/${logId}`
  );
}

export async function deleteMortalityLog(
  farm: FarmDoc,
  log: MortalityLogDoc
): Promise<void> {
  await requireVerifiedUserAsync();
  const maxRestorable = Math.max(0, farm.initialChicks - farm.currentLiveChicks);
  const safeDied = clampFiniteInt(log.countDied, 0, maxRestorable, 0);
  const logRef = doc(db, 'farms', farm.id, 'mortalityLogs', log.id);
  const farmRef = doc(db, 'farms', farm.id);

  const batch = writeBatch(db);
  batch.delete(logRef);
  if (safeDied > 0) {
    batch.update(farmRef, {
      currentLiveChicks: increment(safeDied),
      updatedAt: serverTimestamp(),
    });
  }

  await awaitWithOfflineGrace(
    batch.commit(),
    OperationType.DELETE,
    `farms/${farm.id}/mortalityLogs/${log.id}`
  );
}

export async function completeVaccineAndLogCost(
  farmId: string,
  vaccine: VaccineDoc,
  completedDate: string,
  costKes: number,
  notes: string,
  existingVaccineExpense?: ExpenseDoc | null
): Promise<void> {
  const user = await requireVerifiedUserAsync();
  const actorName = getActorLabel(user);
  const nowMs = Date.now();

  const safeCost = clampFiniteNumber(costKes, 0, 1000000, 0);
  const safeDate = SCHEMA_LIMITS.datePattern.test(completedDate)
    ? completedDate
    : new Date().toISOString().slice(0, 10);
  const safeNotes = clampString(notes, SCHEMA_LIMITS.notesMax);
  const baseVer = clampFiniteInt(vaccine.editVersion ?? 1, 1, 1000000, 1);

  const vaxRef = doc(db, 'farms', farmId, 'vaccines', vaccine.id);
  const eventRef = doc(db, 'farms', farmId, 'syncConflicts', makeDocId('sync'));
  const summaryText =
    clampString(
      `${safeCost > 0 ? formatKes(safeCost) : 'No cost logged'} · ${formatDateShort(safeDate)}`,
      SCHEMA_LIMITS.summaryTextMax
    ) || 'Vaccine completed';

  // Batch 1 updates the scheduled vaccine milestone and logs the edit event for conflict tracking.
  const batch = writeBatch(db);
  batch.update(vaxRef, {
    status: 'completed' as VaccineStatus,
    completedDate: safeDate,
    costKes: safeCost,
    notes: safeNotes,
    editVersion: increment(1),
    clientEditedAtMs: nowMs,
    lastEditedByUid: user.uid,
    lastEditedByName: actorName,
    updatedAt: serverTimestamp(),
  });
  batch.set(eventRef, {
    targetType: 'vaccine',
    targetId: vaccine.id,
    targetTitle: clampString(vaccine.name, SCHEMA_LIMITS.titleMax) || 'Vaccine',
    baseVersion: baseVer,
    clientEditedAtMs: nowMs,
    actorUid: user.uid,
    actorName,
    summaryText,
    restoreAmountKes: safeCost,
    restoreCount: 0,
    restoreExtraCount: 0,
    restoreDate: safeDate,
    restoreLabel: clampString(vaccine.method, SCHEMA_LIMITS.quantityLabelMax),
    restoreCategory: 'vaccine',
    restoreNotes: safeNotes,
    resolvedAtMs: 0,
    resolvedByUid: '',
    createdAt: serverTimestamp(),
  });

  await awaitWithOfflineGrace(
    batch.commit(),
    OperationType.WRITE,
    `farms/${farmId}/vaccines/${vaccine.id}`
  );

  // Deterministic expense ID per scheduled vaccine prevents duplicate vaccine expenses
  // if two offline partners mark the same vaccine done before reconnecting.
  const deterministicExpId = `exp_vax_${vaccine.id}`;
  const expRef = doc(db, 'farms', farmId, 'expenses', deterministicExpId);
  if (existingVaccineExpense) {
    await awaitWithOfflineGrace(
      updateDoc(expRef, {
        amountKes: safeCost,
        date: safeDate,
        notes: safeNotes || 'Logged from vaccine schedule',
        editVersion: increment(1),
        clientEditedAtMs: nowMs,
        lastEditedByUid: user.uid,
        lastEditedByName: actorName,
        updatedAt: serverTimestamp(),
      }),
      OperationType.UPDATE,
      `farms/${farmId}/expenses/${deterministicExpId}`
    );
  } else if (safeCost > 0) {
    // If both offline partners race to create exp_vax_<id>, only the first create succeeds;
    // any newer edit is automatically synced onto the single doc by reconcileConflictWinner.
    try {
      await awaitWithOfflineGrace(
        setDoc(expRef, {
          category: 'vaccine',
          title: clampString(vaccine.name, SCHEMA_LIMITS.titleMax),
          amountKes: safeCost,
          quantityLabel: clampString(vaccine.method, SCHEMA_LIMITS.quantityLabelMax),
          date: safeDate,
          notes: safeNotes || 'Logged from vaccine schedule',
          needsCostReview: false,
          createdByUid: user.uid,
          editVersion: 1,
          clientEditedAtMs: nowMs,
          lastEditedByUid: user.uid,
          lastEditedByName: actorName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
        OperationType.CREATE,
        `farms/${farmId}/expenses/${deterministicExpId}`
      );
    } catch {
      // Safe no-op if a partner already created this deterministic vaccine cost record
    }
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
  const user = await requireVerifiedUserAsync();
  const actorName = getActorLabel(user);
  const nowMs = Date.now();

  const vaxId = makeDocId('vax');
  const vaxRef = doc(db, 'farms', farmId, 'vaccines', vaxId);
  const safeScheduledDate = SCHEMA_LIMITS.datePattern.test(payload.scheduledDate)
    ? payload.scheduledDate
    : new Date().toISOString().slice(0, 10);

  await awaitWithOfflineGrace(
    setDoc(vaxRef, {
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
      editVersion: 1,
      clientEditedAtMs: nowMs,
      lastEditedByUid: user.uid,
      lastEditedByName: actorName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
    OperationType.CREATE,
    `farms/${farmId}/vaccines/${vaxId}`
  );
}

export async function addOrUpdateEggLog(
  farmId: string,
  payload: {
    id?: string;
    baseVersion?: number;
    date: string;
    periodType: EggPeriodType;
    traysCount: number;
    looseEggs: number;
    pricePerTrayKes: number;
    notes: string;
  }
): Promise<void> {
  const user = await requireVerifiedUserAsync();
  const actorName = getActorLabel(user);
  const nowMs = Date.now();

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
    const eventRef = doc(db, 'farms', farmId, 'syncConflicts', makeDocId('sync'));
    const baseVer = clampFiniteInt(payload.baseVersion ?? 1, 1, 1000000, 1);
    const looseText = loose > 0 ? ` + ${loose} eggs` : '';
    const targetTitle = clampString(
      `Eggs · ${formatDateShort(safeDate)}`,
      SCHEMA_LIMITS.titleMax
    ) || 'Egg Log';
    const summaryText =
      clampString(
        `${trays} tray(s)${looseText} · ${formatKes(totalIncomeKes)}`,
        SCHEMA_LIMITS.summaryTextMax
      ) || targetTitle;

    const batch = writeBatch(db);
    batch.update(ref, {
      date: safeDate,
      periodType: payload.periodType,
      traysCount: trays,
      looseEggs: loose,
      pricePerTrayKes: price,
      totalIncomeKes,
      notes: safeNotes,
      editVersion: increment(1),
      clientEditedAtMs: nowMs,
      lastEditedByUid: user.uid,
      lastEditedByName: actorName,
      updatedAt: serverTimestamp(),
    });
    batch.set(eventRef, {
      targetType: 'eggLog',
      targetId: payload.id,
      targetTitle,
      baseVersion: baseVer,
      clientEditedAtMs: nowMs,
      actorUid: user.uid,
      actorName,
      summaryText,
      restoreAmountKes: price,
      restoreCount: trays,
      restoreExtraCount: loose,
      restoreDate: safeDate,
      restoreLabel: payload.periodType,
      restoreCategory: '',
      restoreNotes: safeNotes,
      resolvedAtMs: 0,
      resolvedByUid: '',
      createdAt: serverTimestamp(),
    });

    await awaitWithOfflineGrace(
      batch.commit(),
      OperationType.UPDATE,
      `farms/${farmId}/eggLogs/${payload.id}`
    );
  } else {
    const logId = makeDocId('egg');
    const ref = doc(db, 'farms', farmId, 'eggLogs', logId);
    await awaitWithOfflineGrace(
      setDoc(ref, {
        date: safeDate,
        periodType: payload.periodType,
        traysCount: trays,
        looseEggs: loose,
        pricePerTrayKes: price,
        totalIncomeKes,
        notes: safeNotes,
        createdByUid: user.uid,
        editVersion: 1,
        clientEditedAtMs: nowMs,
        lastEditedByUid: user.uid,
        lastEditedByName: actorName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
      OperationType.CREATE,
      `farms/${farmId}/eggLogs/${logId}`
    );
  }
}

export async function deleteEggLog(farmId: string, eggLogId: string): Promise<void> {
  await requireVerifiedUserAsync();
  const ref = doc(db, 'farms', farmId, 'eggLogs', eggLogId);
  await awaitWithOfflineGrace(
    deleteDoc(ref),
    OperationType.DELETE,
    `farms/${farmId}/eggLogs/${eggLogId}`
  );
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
  const user = await requireVerifiedUserAsync();
  const actorName = getActorLabel(user);
  const nowMs = Date.now();
  const ref = doc(db, 'farms', farmId);
  const cleanPayload: Record<string, unknown> = {
    editVersion: increment(1),
    clientEditedAtMs: nowMs,
    lastEditedByUid: user.uid,
    lastEditedByName: actorName,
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

  await awaitWithOfflineGrace(
    updateDoc(ref, cleanPayload),
    OperationType.UPDATE,
    `farms/${farmId}`
  );
}

export function detectSyncConflicts(events: SyncEventDoc[]): SyncConflictGroup[] {
  const unresolved = events.filter((ev) => ev.resolvedAtMs === 0);
  const byTarget = new Map<string, SyncEventDoc[]>();

  for (const ev of unresolved) {
    const key = `${ev.targetType}:${ev.targetId}`;
    const list = byTarget.get(key) || [];
    list.push(ev);
    byTarget.set(key, list);
  }

  const groups: SyncConflictGroup[] = [];
  for (const [key, list] of byTarget.entries()) {
    if (list.length < 2) continue;

    // Group events by baseVersion; any baseVersion touched by 2+ distinct actors is a simultaneous edit.
    // For scheduled vaccines, any 2 unresolved completions by different actors also flag a conflict.
    const byBase = new Map<number, Set<string>>();
    const allActors = new Set<string>();
    for (const ev of list) {
      allActors.add(ev.actorUid);
      const actors = byBase.get(ev.baseVersion) || new Set<string>();
      actors.add(ev.actorUid);
      byBase.set(ev.baseVersion, actors);
    }

    const isVaccineDoubleDone = list[0].targetType === 'vaccine' && allActors.size >= 2;
    const hasSharedBaseConflict = Array.from(byBase.values()).some((actors) => actors.size >= 2);
    if (!isVaccineDoubleDone && !hasSharedBaseConflict) continue;

    const sorted = [...list].sort((a, b) => b.clientEditedAtMs - a.clientEditedAtMs);
    const newest = sorted[0];
    const earlier = sorted.find((ev) => ev.actorUid !== newest.actorUid) || sorted[1];

    groups.push({
      key,
      targetType: newest.targetType,
      targetId: newest.targetId,
      targetTitle: newest.targetTitle,
      newest,
      earlier,
      allEvents: sorted,
    });
  }

  groups.sort((a, b) => b.newest.clientEditedAtMs - a.newest.clientEditedAtMs);
  return groups;
}

async function applySyncSnapshotToTarget(
  farmId: string,
  event: SyncEventDoc,
  existingVaccineExpense?: ExpenseDoc | null
): Promise<void> {
  const safeDate = SCHEMA_LIMITS.datePattern.test(event.restoreDate)
    ? event.restoreDate
    : new Date().toISOString().slice(0, 10);

  if (event.targetType === 'expense') {
    const ref = doc(db, 'farms', farmId, 'expenses', event.targetId);
    const validCat = ['chicks', 'feed', 'vaccine', 'medicine', 'extra'].includes(
      event.restoreCategory
    )
      ? (event.restoreCategory as ExpenseCategory)
      : 'extra';
    await awaitWithOfflineGrace(
      updateDoc(ref, {
        category: validCat,
        title: clampString(event.targetTitle, SCHEMA_LIMITS.titleMax) || 'Farm Cost',
        amountKes: clampFiniteNumber(event.restoreAmountKes, 0, 10000000, 0),
        quantityLabel: clampString(event.restoreLabel, SCHEMA_LIMITS.quantityLabelMax),
        date: safeDate,
        notes: clampString(event.restoreNotes, SCHEMA_LIMITS.notesMax),
        editVersion: increment(1),
        clientEditedAtMs: event.clientEditedAtMs,
        lastEditedByUid: event.actorUid,
        lastEditedByName: clampString(event.actorName, SCHEMA_LIMITS.actorNameMax),
        updatedAt: serverTimestamp(),
      }),
      OperationType.UPDATE,
      `farms/${farmId}/expenses/${event.targetId}`
    );
  } else if (event.targetType === 'eggLog') {
    const ref = doc(db, 'farms', farmId, 'eggLogs', event.targetId);
    const trays = clampFiniteInt(event.restoreCount, 0, 5000, 0);
    const loose = clampFiniteInt(event.restoreExtraCount, 0, 29, 0);
    const price = clampFiniteNumber(event.restoreAmountKes, 0, 5000, 0);
    const totalIncomeKes = Math.round((trays + loose / 30) * price);
    const periodType: EggPeriodType = event.restoreLabel === 'weekly' ? 'weekly' : 'daily';

    await awaitWithOfflineGrace(
      updateDoc(ref, {
        date: safeDate,
        periodType,
        traysCount: trays,
        looseEggs: loose,
        pricePerTrayKes: price,
        totalIncomeKes,
        notes: clampString(event.restoreNotes, SCHEMA_LIMITS.eggNotesMax),
        editVersion: increment(1),
        clientEditedAtMs: event.clientEditedAtMs,
        lastEditedByUid: event.actorUid,
        lastEditedByName: clampString(event.actorName, SCHEMA_LIMITS.actorNameMax),
        updatedAt: serverTimestamp(),
      }),
      OperationType.UPDATE,
      `farms/${farmId}/eggLogs/${event.targetId}`
    );
  } else if (event.targetType === 'vaccine') {
    const vaxRef = doc(db, 'farms', farmId, 'vaccines', event.targetId);
    const safeCost = clampFiniteNumber(event.restoreAmountKes, 0, 1000000, 0);
    const safeNotes = clampString(event.restoreNotes, SCHEMA_LIMITS.notesMax);
    await awaitWithOfflineGrace(
      updateDoc(vaxRef, {
        status: 'completed' as VaccineStatus,
        completedDate: safeDate,
        costKes: safeCost,
        notes: safeNotes,
        editVersion: increment(1),
        clientEditedAtMs: event.clientEditedAtMs,
        lastEditedByUid: event.actorUid,
        lastEditedByName: clampString(event.actorName, SCHEMA_LIMITS.actorNameMax),
        updatedAt: serverTimestamp(),
      }),
      OperationType.UPDATE,
      `farms/${farmId}/vaccines/${event.targetId}`
    );

    const deterministicExpId = `exp_vax_${event.targetId}`;
    const expRef = doc(db, 'farms', farmId, 'expenses', deterministicExpId);
    if (existingVaccineExpense) {
      await awaitWithOfflineGrace(
        updateDoc(expRef, {
          amountKes: safeCost,
          date: safeDate,
          notes: safeNotes || 'Logged from vaccine schedule',
          editVersion: increment(1),
          clientEditedAtMs: event.clientEditedAtMs,
          lastEditedByUid: event.actorUid,
          lastEditedByName: clampString(event.actorName, SCHEMA_LIMITS.actorNameMax),
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `farms/${farmId}/expenses/${deterministicExpId}`
      );
    } else if (safeCost > 0) {
      await awaitWithOfflineGrace(
        setDoc(expRef, {
          category: 'vaccine',
          title: clampString(event.targetTitle, SCHEMA_LIMITS.titleMax) || 'Vaccine',
          amountKes: safeCost,
          quantityLabel: clampString(event.restoreLabel, SCHEMA_LIMITS.quantityLabelMax),
          date: safeDate,
          notes: safeNotes || 'Logged from vaccine schedule',
          needsCostReview: false,
          createdByUid: event.actorUid,
          editVersion: 1,
          clientEditedAtMs: event.clientEditedAtMs,
          lastEditedByUid: event.actorUid,
          lastEditedByName: clampString(event.actorName, SCHEMA_LIMITS.actorNameMax),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
        OperationType.CREATE,
        `farms/${farmId}/expenses/${deterministicExpId}`
      );
    }
  }
}

export async function reconcileConflictWinner(
  farmId: string,
  conflict: SyncConflictGroup,
  currentClientEditedAtMs: number,
  existingVaccineExpense?: ExpenseDoc | null
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  if (currentClientEditedAtMs >= conflict.newest.clientEditedAtMs) return;
  if (user.uid !== conflict.newest.actorUid) return;

  await applySyncSnapshotToTarget(farmId, conflict.newest, existingVaccineExpense);
}

export async function resolveConflictGroup(
  farmId: string,
  conflict: SyncConflictGroup,
  choice: 'keep_current' | 'use_earlier',
  existingVaccineExpense?: ExpenseDoc | null
): Promise<void> {
  const user = await requireVerifiedUserAsync();
  const nowMs = Date.now();

  if (choice === 'use_earlier') {
    const actorName = getActorLabel(user);
    const updatedEvent: SyncEventDoc = {
      ...conflict.earlier,
      clientEditedAtMs: nowMs,
      actorUid: user.uid,
      actorName,
    };
    await applySyncSnapshotToTarget(farmId, updatedEvent, existingVaccineExpense);
  }

  const batch = writeBatch(db);
  let hasWrites = false;
  for (const ev of conflict.allEvents) {
    if (ev.resolvedAtMs === 0) {
      hasWrites = true;
      batch.update(doc(db, 'farms', farmId, 'syncConflicts', ev.id), {
        resolvedAtMs: nowMs,
        resolvedByUid: user.uid,
      });
    }
  }

  if (hasWrites) {
    await awaitWithOfflineGrace(
      batch.commit(),
      OperationType.UPDATE,
      `farms/${farmId}/syncConflicts`
    );
  }
}

export type { ExpenseDoc };
