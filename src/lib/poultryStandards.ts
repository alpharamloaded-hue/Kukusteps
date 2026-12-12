import type { KeyboardEvent } from 'react';
import { ExpenseCategory } from '../types';

export function blockNegativeKeys(e: KeyboardEvent<HTMLInputElement>): void {
  if (e.key === '-' || e.key === '+' || e.key === 'e' || e.key === 'E') {
    e.preventDefault();
  }
}

export function sanitizeNonNegativeNumberString(
  raw: string,
  allowDecimal = false
): string {
  const cleaned = raw.replace(allowDecimal ? /[^0-9.]/g : /[^0-9]/g, '');
  if (!allowDecimal) return cleaned;
  const firstDot = cleaned.indexOf('.');
  if (firstDot === -1) return cleaned;
  return cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '');
}

export function formatInputWithCommas(raw: string, allowDecimal = false): string {
  const sanitized = sanitizeNonNegativeNumberString(raw, allowDecimal);
  if (!sanitized) return '';

  const hasDot = allowDecimal && sanitized.includes('.');
  const [rawInt, rawDec = ''] = sanitized.split('.');
  const normalizedInt = rawInt.replace(/^0+(?=\d)/, '') || (hasDot ? '0' : rawInt);
  const formattedInt = normalizedInt.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  if (!hasDot) return formattedInt;
  return `${formattedInt}.${rawDec}`;
}

export function parseCommaNumber(formatted: string): number {
  const cleaned = formatted.replace(/,/g, '').trim();
  if (!cleaned) return NaN;
  return Number(cleaned);
}

export function formatFeedQuantityLabel(count: number, unit: 'sacks' | 'kg'): string {
  const safe = Math.max(1, Math.round(count));
  if (unit === 'kg') return `${safe} kg`;
  return safe === 1 ? '1 sack' : `${safe} sacks`;
}

export function parseFeedQuantityLabel(label: string): { count: number; unit: 'sacks' | 'kg' } {
  const lower = label.toLowerCase();
  const numMatch = lower.match(/\d+/);
  const num = numMatch ? Math.max(1, parseInt(numMatch[0], 10)) : 1;
  if (lower.includes('kg') && !lower.includes('sack')) {
    return { count: num, unit: 'kg' };
  }
  if (lower.includes('1 sack') || lower.includes('70 kg')) {
    return { count: 1, unit: 'sacks' };
  }
  return { count: num, unit: 'sacks' };
}

export interface WeeklyFeedStandard {
  week: number;
  stageName: string;
  feedType: string;
  gramsPerBirdPerDay: number;
  note: string;
}

export const COMMERCIAL_LAYERS_FEED_TABLE: WeeklyFeedStandard[] = [
  { week: 1, stageName: 'Starter Chick Stage', feedType: 'Chick Starter Mash', gramsPerBirdPerDay: 13, note: 'Keep brooder warm (32–34°C), clean water + glucose/vitamins' },
  { week: 2, stageName: 'Starter Chick Stage', feedType: 'Chick Starter Mash', gramsPerBirdPerDay: 20, note: '1st Gumboro vaccine window, plenty of feeder space' },
  { week: 3, stageName: 'Starter Chick Stage', feedType: 'Chick Starter Mash', gramsPerBirdPerDay: 27, note: '2nd Gumboro booster, keep litter dry' },
  { week: 4, stageName: 'Starter Chick Stage', feedType: 'Chick Starter Mash', gramsPerBirdPerDay: 33, note: 'Newcastle booster, reduce brooder heat gradually' },
  { week: 5, stageName: 'Starter Chick Stage', feedType: 'Chick Starter Mash', gramsPerBirdPerDay: 38, note: 'Strong feathering, ensure good airflow' },
  { week: 6, stageName: 'Starter Chick Stage', feedType: 'Chick Starter Mash', gramsPerBirdPerDay: 42, note: 'Steady chick mash, prepare for Week 7 Fowl Typhoid' },
  { week: 7, stageName: 'Starter Chick Stage', feedType: 'Chick Starter Mash', gramsPerBirdPerDay: 46, note: 'Fowl Typhoid vaccine window (around Day 48)' },
  { week: 8, stageName: 'Starter to Grower Transition', feedType: 'Chick Mash -> Growers Mash', gramsPerBirdPerDay: 50, note: 'Mix 50/50 Chick + Growers Mash for 5 days, Wing-web Fowl Pox' },
  { week: 9, stageName: 'Grower Stage', feedType: 'Growers Mash', gramsPerBirdPerDay: 55, note: 'Full Growers Mash, monitor even body weight' },
  { week: 10, stageName: 'Grower Stage', feedType: 'Growers Mash', gramsPerBirdPerDay: 60, note: 'Provide grit / clean deep litter' },
  { week: 11, stageName: 'Grower Stage', feedType: 'Growers Mash', gramsPerBirdPerDay: 64, note: 'Steady frame growth' },
  { week: 12, stageName: 'Grower Stage', feedType: 'Growers Mash', gramsPerBirdPerDay: 68, note: 'Prevent overcrowding at feeders' },
  { week: 13, stageName: 'Grower Stage', feedType: 'Growers Mash', gramsPerBirdPerDay: 72, note: 'Deworming check if advised by vet' },
  { week: 14, stageName: 'Grower Stage', feedType: 'Growers Mash', gramsPerBirdPerDay: 76, note: 'Check comb growth and uniformity' },
  { week: 15, stageName: 'Grower Stage', feedType: 'Growers Mash', gramsPerBirdPerDay: 80, note: 'Prepare laying nests in poultry house' },
  { week: 16, stageName: 'Pre-Lay Stage', feedType: 'Growers Mash', gramsPerBirdPerDay: 84, note: 'Deworming + Pre-Lay Newcastle/IB/EDS booster' },
  { week: 17, stageName: 'Pre-Lay Stage', feedType: 'Growers -> Layers Mash', gramsPerBirdPerDay: 88, note: 'Start mixing Layers Mash gradually as combs redden' },
  { week: 18, stageName: 'Point of Lay', feedType: 'Layers Mash', gramsPerBirdPerDay: 95, note: 'First pullet eggs may appear; 14–16 hrs light' },
  { week: 19, stageName: 'Early Laying Stage', feedType: 'Layers Mash', gramsPerBirdPerDay: 105, note: 'Collect eggs 3 times daily, add oyster shell calcium' },
  { week: 20, stageName: 'Laying Stage', feedType: 'Layers Mash', gramsPerBirdPerDay: 115, note: 'Production rising fast toward peak' },
  { week: 21, stageName: 'Peak Laying Stage', feedType: 'Layers Mash', gramsPerBirdPerDay: 120, note: 'Full production ration (~120 g per hen per day)' },
];

export interface FlockCalculations {
  ageDays: number;
  completedWeeks: number;
  remainderDays: number;
  currentWeekNumber: number;
  stageName: string;
  feedType: string;
  note: string;
  gramsPerBird: number;
  dailyKgTotal: number;
  morningKg: number;
  afternoonKg: number;
  daysPer70KgSack: number;
  daysForTwoSacks: number;
  waterLitersEstimate: number;
}

export function getFlockAgeAndStage(
  arrivalDate: string,
  liveBirds: number,
  referenceDate: Date = new Date()
): FlockCalculations {
  const [y, m, d] = arrivalDate.split('-').map(Number);
  const startUtc = Date.UTC(y, (m || 1) - 1, d || 1);
  const nowUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffDays = Math.max(0, Math.floor((nowUtc - startUtc) / (1000 * 60 * 60 * 24)));
  const completedWeeks = Math.floor(diffDays / 7);
  const remainderDays = diffDays % 7;
  const currentWeekNumber = Math.max(1, completedWeeks + 1);

  const row =
    COMMERCIAL_LAYERS_FEED_TABLE.find((item) => item.week === currentWeekNumber) ||
    COMMERCIAL_LAYERS_FEED_TABLE[COMMERCIAL_LAYERS_FEED_TABLE.length - 1];

  const safeBirds = Math.max(0, liveBirds);
  const dailyKgTotal = (safeBirds * row.gramsPerBirdPerDay) / 1000;
  const morningKg = dailyKgTotal / 2;
  const afternoonKg = dailyKgTotal / 2;
  const daysPer70KgSack = dailyKgTotal > 0 ? 70 / dailyKgTotal : 0;
  const daysForTwoSacks = dailyKgTotal > 0 ? 140 / dailyKgTotal : 0;
  const waterLitersEstimate = Math.round(dailyKgTotal * 2.1);

  return {
    ageDays: diffDays,
    completedWeeks,
    remainderDays,
    currentWeekNumber,
    stageName: row.stageName,
    feedType: row.feedType,
    note: row.note,
    gramsPerBird: row.gramsPerBirdPerDay,
    dailyKgTotal,
    morningKg,
    afternoonKg,
    daysPer70KgSack,
    daysForTwoSacks,
    waterLitersEstimate,
  };
}

export function formatKes(amount: number): string {
  const rounded = Math.round(amount);
  return `KES ${rounded.toLocaleString('en-KE')}`;
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  chicks: 'Chicks',
  feed: 'Feeds',
  vaccine: 'Vaccines',
  medicine: 'Medicines',
  extra: 'Extras',
};

export const CATEGORY_HINTS: Record<ExpenseCategory, string> = {
  chicks: 'Day-old chicks, pullets, flock purchase',
  feed: 'Starter mash, growers mash, layers mash, sacks',
  vaccine: 'Newcastle, Gumboro, Fowl Typhoid, Wing injection',
  medicine: 'Vitamins, glucose, antibiotics, dewormers',
  extra: 'Charcoal/jiko, transport, sawdust, drinkers, miscellaneous',
};

export interface SeedExpenseItem {
  category: ExpenseCategory;
  title: string;
  amountKes: number;
  quantityLabel: string;
  date: string;
  notes: string;
  needsCostReview: boolean;
}

export interface SeedMortalityItem {
  date: string;
  countDied: number;
  reason: string;
}

export interface SeedVaccineItem {
  orderIndex: number;
  name: string;
  stageLabel: string;
  scheduledDate: string;
  status: 'completed' | 'upcoming';
  costKes: number;
  method: string;
  completedDate: string;
  notes: string;
}

export const DEFAULT_SEED_EXPENSES: SeedExpenseItem[] = [
  {
    category: 'feed',
    title: 'Chick Mash Starter',
    amountKes: 8600,
    quantityLabel: '2 sacks',
    date: '2026-12-08',
    notes: 'Third feed batch (2 sacks, ~2 weeks)',
    needsCostReview: false,
  },
  {
    category: 'vaccine',
    title: '4th Vaccine — Newcastle Booster (Lasota)',
    amountKes: 550,
    quantityLabel: '300 chicks dose',
    date: '2026-12-02',
    notes: 'Fourth Kenyan layer vaccine',
    needsCostReview: false,
  },
  {
    category: 'vaccine',
    title: '3rd Vaccine — Gumboro (2nd Dose)',
    amountKes: 450,
    quantityLabel: '300 chicks dose',
    date: '2026-11-24',
    notes: 'Third Kenyan layer vaccine',
    needsCostReview: false,
  },
  {
    category: 'feed',
    title: 'Chick Mash Starter (2 Sacks)',
    amountKes: 8600,
    quantityLabel: '2 sacks',
    date: '2026-11-18',
    notes: 'Second feed batch',
    needsCostReview: false,
  },
  {
    category: 'vaccine',
    title: '2nd Vaccine — Gumboro (1st Dose)',
    amountKes: 500,
    quantityLabel: '300 chicks dose',
    date: '2026-11-16',
    notes: 'Second Kenyan layer vaccine',
    needsCostReview: false,
  },
  {
    category: 'vaccine',
    title: '1st Vaccine — Newcastle + IB',
    amountKes: 400,
    quantityLabel: '300 chicks dose',
    date: '2026-11-06',
    notes: 'First Kenyan layer vaccine',
    needsCostReview: false,
  },
  {
    category: 'feed',
    title: 'Chick Mash Starter (1st Batch)',
    amountKes: 4300,
    quantityLabel: '70 kg (1 sack)',
    date: '2026-11-04',
    notes: 'Arrival day starter feed',
    needsCostReview: false,
  },
  {
    category: 'medicine',
    title: 'Multivitamin / Glucose',
    amountKes: 800,
    quantityLabel: '1 pack',
    date: '2026-11-04',
    notes: 'Arrival chick stress & energy support',
    needsCostReview: false,
  },
  {
    category: 'extra',
    title: 'Charcoal',
    amountKes: 3000,
    quantityLabel: '1',
    date: '2026-11-04',
    notes: 'Brooder heating charcoal',
    needsCostReview: false,
  },
  {
    category: 'chicks',
    title: '300 Layer Chicks',
    amountKes: 48000,
    quantityLabel: '300 chicks',
    date: '2026-11-04',
    notes: 'Day-old commercial layer chicks cost',
    needsCostReview: false,
  },
  {
    category: 'extra',
    title: 'Transport & Miscellaneous',
    amountKes: 2000,
    quantityLabel: '1',
    date: '2026-11-04',
    notes: 'Transport and miscellaneous setup expenses',
    needsCostReview: false,
  },
];

export const DEFAULT_SEED_MORTALITY: SeedMortalityItem[] = [
  {
    date: '2026-11-04',
    countDied: 14,
    reason: 'Day 1 size / weak chicks on arrival',
  },
  {
    date: '2026-12-08',
    countDied: 1,
    reason: 'Stumbling / suffocation',
  },
];

export const DEFAULT_SEED_VACCINES: SeedVaccineItem[] = [
  {
    orderIndex: 1,
    name: '1st Vaccine: Newcastle + IB',
    stageLabel: 'Week 1 (Done)',
    scheduledDate: '2026-11-06',
    status: 'completed',
    costKes: 400,
    method: 'Eye drop / Drinking water',
    completedDate: '2026-11-06',
    notes: 'First vaccine completed',
  },
  {
    orderIndex: 2,
    name: '2nd Vaccine: Gumboro (1st Dose)',
    stageLabel: 'Week 2 (Done)',
    scheduledDate: '2026-11-16',
    status: 'completed',
    costKes: 500,
    method: 'Drinking water',
    completedDate: '2026-11-16',
    notes: 'Second vaccine completed',
  },
  {
    orderIndex: 3,
    name: '3rd Vaccine: Gumboro (2nd Booster)',
    stageLabel: 'Week 3 (Done)',
    scheduledDate: '2026-11-24',
    status: 'completed',
    costKes: 450,
    method: 'Drinking water',
    completedDate: '2026-11-24',
    notes: 'Third vaccine completed',
  },
  {
    orderIndex: 4,
    name: '4th Vaccine: Newcastle Booster (Lasota)',
    stageLabel: 'Week 4 (Done)',
    scheduledDate: '2026-12-02',
    status: 'completed',
    costKes: 550,
    method: 'Drinking water',
    completedDate: '2026-12-02',
    notes: 'Fourth vaccine completed',
  },
  {
    orderIndex: 5,
    name: '5th Vaccine: Fowl Typhoid',
    stageLabel: 'Week 7 (Next Due)',
    scheduledDate: '2026-12-22',
    status: 'upcoming',
    costKes: 0,
    method: 'Intramuscular injection',
    completedDate: '',
    notes: 'Scheduled for 22 Dec 2026 before wing injection',
  },
  {
    orderIndex: 6,
    name: '6th Vaccine: Fowl Pox (Wing Injection)',
    stageLabel: 'Week 8–9',
    scheduledDate: '2027-01-05',
    status: 'upcoming',
    costKes: 0,
    method: 'Wing-web stab injection',
    completedDate: '',
    notes: 'Wing injection vaccine following Dec 22 dose',
  },
  {
    orderIndex: 7,
    name: '7th Milestone: Deworming + Pre-Lay Booster',
    stageLabel: 'Week 16 (Before Laying)',
    scheduledDate: '2027-02-24',
    status: 'upcoming',
    costKes: 0,
    method: 'Drinking water + injection',
    completedDate: '',
    notes: 'Prepare birds before egg laying begins at Week 18',
  },
];

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function generateLayerVaccinesForArrival(arrivalDate: string): SeedVaccineItem[] {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(arrivalDate) ? arrivalDate : todayIsoDate();
  const blueprint: Array<{
    orderIndex: number;
    dayOffset: number;
    name: string;
    stageLabel: string;
    method: string;
    notes: string;
  }> = [
    {
      orderIndex: 1,
      dayOffset: 2,
      name: '1st Vaccine: Newcastle + IB',
      stageLabel: 'Week 1',
      method: 'Eye drop / Drinking water',
      notes: 'First Kenyan commercial layer vaccine (Day 2–7)',
    },
    {
      orderIndex: 2,
      dayOffset: 12,
      name: '2nd Vaccine: Gumboro (1st Dose)',
      stageLabel: 'Week 2',
      method: 'Drinking water',
      notes: 'First Gumboro IBD protection dose',
    },
    {
      orderIndex: 3,
      dayOffset: 20,
      name: '3rd Vaccine: Gumboro (2nd Booster)',
      stageLabel: 'Week 3',
      method: 'Drinking water',
      notes: 'Second Gumboro booster dose',
    },
    {
      orderIndex: 4,
      dayOffset: 28,
      name: '4th Vaccine: Newcastle Booster (Lasota)',
      stageLabel: 'Week 4',
      method: 'Drinking water',
      notes: 'Lasota booster dose',
    },
    {
      orderIndex: 5,
      dayOffset: 48,
      name: '5th Vaccine: Fowl Typhoid',
      stageLabel: 'Week 7',
      method: 'Intramuscular injection',
      notes: 'Scheduled around Week 7 before wing injection',
    },
    {
      orderIndex: 6,
      dayOffset: 62,
      name: '6th Vaccine: Fowl Pox (Wing Injection)',
      stageLabel: 'Week 8–9',
      method: 'Wing-web stab injection',
      notes: 'Wing-web stab vaccination',
    },
    {
      orderIndex: 7,
      dayOffset: 112,
      name: '7th Milestone: Deworming + Pre-Lay Booster',
      stageLabel: 'Week 16 (Before Laying)',
      method: 'Drinking water + injection',
      notes: 'Prepare birds before egg laying begins at Week 18',
    },
  ];

  return blueprint.map((item) => ({
    orderIndex: item.orderIndex,
    name: item.name,
    stageLabel: item.stageLabel,
    scheduledDate: addDaysIso(safeDate, item.dayOffset),
    status: 'upcoming',
    costKes: 0,
    method: item.method,
    completedDate: '',
    notes: item.notes,
  }));
}
