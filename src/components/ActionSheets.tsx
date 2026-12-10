import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  EggLogDoc,
  EggPeriodType,
  ExpenseCategory,
  ExpenseDoc,
  FarmDoc,
  SCHEMA_LIMITS,
  VaccineDoc,
} from '../types';
import {
  addCustomVaccine,
  addOrUpdateEggLog,
  addOrUpdateExpense,
  completeVaccineAndLogCost,
  deleteEggLog,
  deleteExpense,
  recordMortality,
} from '../lib/farmService';
import {
  blockNegativeKeys,
  CATEGORY_HINTS,
  CATEGORY_LABELS,
  sanitizeNonNegativeNumberString,
  todayIsoDate,
} from '../lib/poultryStandards';
import {
  ExtraCategoryIcon,
  FeedSackIcon,
  MedicineCategoryIcon,
  VaccineCategoryIcon,
} from './ChickenIcons';

interface ExpenseSheetProps {
  farmId: string;
  editing?: ExpenseDoc | null;
  defaultCategory?: ExpenseCategory;
  onClose: () => void;
  onSaved: (msg: string) => void;
}

export const ExpenseSheet: React.FC<ExpenseSheetProps> = ({
  farmId,
  editing,
  defaultCategory = 'feed',
  onClose,
  onSaved,
}) => {
  const [category, setCategory] = useState<ExpenseCategory>(editing?.category || defaultCategory);
  const [title, setTitle] = useState(editing?.title || '');
  const [amountKes, setAmountKes] = useState(
    editing && editing.amountKes > 0 ? String(editing.amountKes) : ''
  );
  const [quantityLabel, setQuantityLabel] = useState(editing?.quantityLabel || '');
  const [date, setDate] = useState(editing?.date || todayIsoDate());
  const [notes, setNotes] = useState(editing?.notes || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const quickTitleSuggestions: Record<ExpenseCategory, string[]> = {
    feed: ['Chick Mash Starter', 'Growers Mash', 'Layers Mash'],
    vaccine: ['Fowl Typhoid Vaccine', 'Wing Injection (Fowl Pox)', 'Newcastle Booster'],
    medicine: ['Multivitamin / Glucose', 'Antibiotic', 'Dewormer'],
    extra: ['Charcoal / Brooding Heat', 'Sawdust / Litter', 'Drinkers / Feeders'],
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const numAmount = Number(amountKes);
    if (!amountKes || Number.isNaN(numAmount) || numAmount < 0) {
      setError('Please enter the cost in KES.');
      return;
    }
    const finalTitle = title.trim() || `${CATEGORY_LABELS[category]} Purchase`;

    setBusy(true);
    try {
      await addOrUpdateExpense(farmId, {
        id: editing?.id,
        category,
        title: finalTitle,
        amountKes: numAmount,
        quantityLabel,
        date,
        notes,
        needsCostReview: false,
      });
      onSaved(editing ? 'Cost updated' : `Saved KES ${Math.round(numAmount).toLocaleString('en-KE')}`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save cost.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!editing) return;
    setBusy(true);
    try {
      await deleteExpense(farmId, editing.id);
      onSaved('Cost removed');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete cost.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white border border-[#E5E0D5] max-h-[92dvh] flex flex-col shadow-xl">
        <div className="w-10 h-1.5 bg-[#E5E0D5] rounded-full mx-auto my-2.5 sm:hidden" />
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#E5E0D5]">
          <h3 className="text-lg font-bold font-display text-[#1C231D]">
            {editing ? 'Edit Farm Cost' : 'Add Farm Cost'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A635B] hover:bg-[#F2EFE6]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-sm font-semibold text-[#1C231D] mb-2">
              1. Pick Category
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['feed', 'vaccine', 'medicine', 'extra'] as ExpenseCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[54px] rounded-xl text-sm font-semibold border transition-colors px-2.5 py-2 flex items-center justify-center gap-2 ${
                    category === cat
                      ? 'bg-[#1F5E3B] text-white border-[#1F5E3B]'
                      : 'bg-[#FAF8F3] text-[#1C231D] border-[#E5E0D5] hover:bg-[#F2EFE6]'
                  }`}
                >
                  <span className="h-7 w-7 rounded-lg bg-white/90 flex items-center justify-center shrink-0">
                    {cat === 'feed' && <FeedSackIcon className="w-5 h-5" />}
                    {cat === 'vaccine' && <VaccineCategoryIcon className="w-5 h-5" />}
                    {cat === 'medicine' && <MedicineCategoryIcon className="w-5 h-5" />}
                    {cat === 'extra' && <ExtraCategoryIcon className="w-5 h-5" />}
                  </span>
                  <span>{CATEGORY_LABELS[cat]}</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-[#5A635B] mt-1.5">{CATEGORY_HINTS[category]}</p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">
              2. Cost Amount (KES)
            </label>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={amountKes}
              onKeyDown={blockNegativeKeys}
              onChange={(e) =>
                setAmountKes(sanitizeNonNegativeNumberString(e.target.value, true))
              }
              placeholder="e.g. 4600"
              autoFocus
              className="w-full min-h-[54px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 text-2xl font-bold font-figures text-[#1C231D] focus:outline-none focus:ring-2 focus:ring-[#1F5E3B]"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">
              3. What did you buy?
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={SCHEMA_LIMITS.titleMax}
              placeholder={`e.g. ${quickTitleSuggestions[category][0]}`}
              className="w-full min-h-[48px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 text-base text-[#1C231D] focus:outline-none focus:ring-2 focus:ring-[#1F5E3B]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {quickTitleSuggestions[category].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setTitle(suggestion)}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-[#F2EFE6] text-xs font-medium text-[#1C231D] hover:bg-[#E5E0D5] transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">
                Quantity (Optional)
              </label>
              <input
                type="text"
                value={quantityLabel}
                onChange={(e) => setQuantityLabel(e.target.value)}
                maxLength={SCHEMA_LIMITS.quantityLabelMax}
                placeholder="e.g. 2 sacks / 70 kg"
                className="w-full min-h-[48px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 text-base text-[#1C231D]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 text-base text-[#1C231D]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">
              Short Note (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={SCHEMA_LIMITS.notesMax}
              placeholder="e.g. Bought from agrovet in town"
              className="w-full min-h-[48px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 text-base text-[#1C231D]"
            />
          </div>

          {error && (
            <p className="text-sm font-medium text-[#B91C1C] bg-red-50 border border-red-200 rounded-xl p-3">
              {error}
            </p>
          )}

          <div className="flex items-center gap-3 pt-2">
            {editing && (
              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="min-h-[52px] px-4 rounded-xl border border-red-200 text-[#B91C1C] hover:bg-red-50 font-semibold flex items-center gap-2 shrink-0"
              >
                <Trash2 className="w-5 h-5" />
                <span>Delete</span>
              </button>
            )}
            <button
              type="submit"
              disabled={busy}
              className="flex-1 min-h-[52px] rounded-xl bg-[#1F5E3B] text-white font-semibold text-base hover:bg-[#17492D] disabled:opacity-60 transition-colors"
            >
              {busy ? 'Saving...' : editing ? 'Save Changes' : 'Save Cost'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface MortalitySheetProps {
  farm: FarmDoc;
  onClose: () => void;
  onSaved: (msg: string) => void;
}

export const MortalitySheet: React.FC<MortalitySheetProps> = ({ farm, onClose, onSaved }) => {
  const [countDied, setCountDied] = useState('1');
  const [date, setDate] = useState(todayIsoDate());
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const quickReasons = [
    'Stumbling / suffocation',
    'Weak chick / size',
    'Cold / brooder stress',
    'Sickness',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const num = Math.floor(Number(countDied));
    if (!num || num < 1) {
      setError('Enter how many chicks died (at least 1).');
      return;
    }
    if (num > farm.currentLiveChicks) {
      setError(`You only have ${farm.currentLiveChicks} live chicks recorded.`);
      return;
    }
    if (!reason.trim()) {
      setError('Please pick or write a short reason.');
      return;
    }

    setBusy(true);
    try {
      await recordMortality(farm, { date, countDied: num, reason });
      onSaved(`Updated live flock to ${farm.currentLiveChicks - num} birds`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save loss.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white border border-[#E5E0D5] shadow-xl">
        <div className="w-10 h-1.5 bg-[#E5E0D5] rounded-full mx-auto my-2.5 sm:hidden" />
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#E5E0D5]">
          <h3 className="text-lg font-bold font-display text-[#1C231D]">Record Chick Loss</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A635B] hover:bg-[#F2EFE6]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">
                How many died?
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={farm.currentLiveChicks}
                value={countDied}
                onKeyDown={blockNegativeKeys}
                onChange={(e) =>
                  setCountDied(sanitizeNonNegativeNumberString(e.target.value, false))
                }
                className="w-full min-h-[52px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 text-2xl font-bold font-figures text-[#1C231D]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[52px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-3 text-base text-[#1C231D]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">Reason</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={SCHEMA_LIMITS.reasonMax}
              placeholder="e.g. Stumbling / suffocation"
              className="w-full min-h-[48px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 text-base text-[#1C231D]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {quickReasons.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-[#F2EFE6] text-xs font-medium text-[#1C231D] hover:bg-[#E5E0D5]"
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-sm font-medium text-[#B91C1C] bg-red-50 border border-red-200 rounded-xl p-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[52px] rounded-xl bg-[#B91C1C] text-white font-semibold text-base hover:bg-red-800 disabled:opacity-60 transition-colors"
          >
            {busy ? 'Updating...' : 'Save Chick Loss'}
          </button>
        </form>
      </div>
    </div>
  );
};

interface EggSheetProps {
  farm: FarmDoc;
  editing?: EggLogDoc | null;
  onClose: () => void;
  onSaved: (msg: string) => void;
}

export const EggSheet: React.FC<EggSheetProps> = ({ farm, editing, onClose, onSaved }) => {
  const [periodType, setPeriodType] = useState<EggPeriodType>(editing?.periodType || 'daily');
  const [traysCount, setTraysCount] = useState(editing ? String(editing.traysCount) : '1');
  const [looseEggs, setLooseEggs] = useState(editing ? String(editing.looseEggs) : '0');
  const [pricePerTray, setPricePerTray] = useState(
    String(editing?.pricePerTrayKes ?? (farm.trayPriceKes || 380))
  );
  const [date, setDate] = useState(editing?.date || todayIsoDate());
  const [notes, setNotes] = useState(editing?.notes || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const previewIncome = Math.round(
    ((Number(traysCount) || 0) + (Number(looseEggs) || 0) / 30) * (Number(pricePerTray) || 0)
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const t = Math.floor(Number(traysCount) || 0);
    const l = Math.floor(Number(looseEggs) || 0);
    const p = Number(pricePerTray) || 0;
    if (t < 0 || l < 0 || p < 0) {
      setError('Numbers cannot be negative.');
      return;
    }
    if (l > 29) {
      setError('Loose eggs must be 0 to 29 (30 eggs make 1 full tray).');
      return;
    }
    if (t === 0 && l === 0) {
      setError('Enter at least 1 tray or loose eggs.');
      return;
    }

    setBusy(true);
    try {
      await addOrUpdateEggLog(farm.id, {
        id: editing?.id,
        date,
        periodType,
        traysCount: t,
        looseEggs: l,
        pricePerTrayKes: Number(pricePerTray) || 0,
        notes,
      });
      onSaved(editing ? 'Egg record updated' : `Saved ${t} tray(s) of eggs`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save eggs.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!editing) return;
    setBusy(true);
    try {
      await deleteEggLog(farm.id, editing.id);
      onSaved('Egg record deleted');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white border border-[#E5E0D5] max-h-[92dvh] flex flex-col shadow-xl">
        <div className="w-10 h-1.5 bg-[#E5E0D5] rounded-full mx-auto my-2.5 sm:hidden" />
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#E5E0D5]">
          <h3 className="text-lg font-bold font-display text-[#1C231D]">
            {editing ? 'Edit Egg Collection' : 'Record Eggs Collected'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A635B] hover:bg-[#F2EFE6]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-sm font-semibold text-[#1C231D] mb-2">
              Recording Type
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#F2EFE6] rounded-xl">
              <button
                type="button"
                onClick={() => setPeriodType('daily')}
                className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                  periodType === 'daily'
                    ? 'bg-white text-[#1C231D] shadow-sm'
                    : 'text-[#5A635B] hover:text-[#1C231D]'
                }`}
              >
                Daily Collection
              </button>
              <button
                type="button"
                onClick={() => setPeriodType('weekly')}
                className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                  periodType === 'weekly'
                    ? 'bg-white text-[#1C231D] shadow-sm'
                    : 'text-[#5A635B] hover:text-[#1C231D]'
                }`}
              >
                Weekly Total
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">
                Full Trays (30 eggs each)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={traysCount}
                onKeyDown={blockNegativeKeys}
                onChange={(e) =>
                  setTraysCount(sanitizeNonNegativeNumberString(e.target.value, false))
                }
                className="w-full min-h-[52px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 text-2xl font-bold font-figures text-[#1C231D]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">
                Extra Loose Eggs (0–29)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={29}
                value={looseEggs}
                onKeyDown={blockNegativeKeys}
                onChange={(e) =>
                  setLooseEggs(sanitizeNonNegativeNumberString(e.target.value, false))
                }
                className="w-full min-h-[52px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 text-2xl font-bold font-figures text-[#1C231D]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">
                Price per Tray (KES)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={pricePerTray}
                onKeyDown={blockNegativeKeys}
                onChange={(e) =>
                  setPricePerTray(sanitizeNonNegativeNumberString(e.target.value, false))
                }
                className="w-full min-h-[48px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 text-base font-bold font-figures text-[#1C231D]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-3 text-base text-[#1C231D]"
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#F2EFE6] p-3.5 flex items-center justify-between">
            <span className="text-sm font-semibold text-[#5A635B]">Estimated Value</span>
            <span className="text-xl font-bold font-figures text-[#1F5E3B]">
              KES {previewIncome.toLocaleString('en-KE')}
            </span>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">
              Note (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={SCHEMA_LIMITS.eggNotesMax}
              placeholder="e.g. Sold 5 trays to local shop"
              className="w-full min-h-[48px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 text-base text-[#1C231D]"
            />
          </div>

          {error && (
            <p className="text-sm font-medium text-[#B91C1C] bg-red-50 border border-red-200 rounded-xl p-3">
              {error}
            </p>
          )}

          <div className="flex items-center gap-3 pt-2">
            {editing && (
              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="min-h-[52px] px-4 rounded-xl border border-red-200 text-[#B91C1C] hover:bg-red-50 font-semibold flex items-center gap-2"
              >
                <Trash2 className="w-5 h-5" />
                <span>Delete</span>
              </button>
            )}
            <button
              type="submit"
              disabled={busy}
              className="flex-1 min-h-[52px] rounded-xl bg-[#1F5E3B] text-white font-semibold text-base hover:bg-[#17492D] disabled:opacity-60 transition-colors"
            >
              {busy ? 'Saving...' : 'Save Eggs'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface CompleteVaccineSheetProps {
  farmId: string;
  vaccine: VaccineDoc;
  onClose: () => void;
  onSaved: (msg: string) => void;
}

export const CompleteVaccineSheet: React.FC<CompleteVaccineSheetProps> = ({
  farmId,
  vaccine,
  onClose,
  onSaved,
}) => {
  const [completedDate, setCompletedDate] = useState(
    vaccine.completedDate || todayIsoDate()
  );
  const [costKes, setCostKes] = useState(vaccine.costKes > 0 ? String(vaccine.costKes) : '');
  const [notes, setNotes] = useState(vaccine.notes || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsedCost = Number(costKes) || 0;
    if (parsedCost < 0) {
      setError('Vaccine cost cannot be negative.');
      return;
    }
    setBusy(true);
    try {
      await completeVaccineAndLogCost(
        farmId,
        vaccine,
        completedDate,
        parsedCost,
        notes
      );
      onSaved(`${vaccine.name} marked done!`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update vaccine.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white border border-[#E5E0D5] shadow-xl">
        <div className="w-10 h-1.5 bg-[#E5E0D5] rounded-full mx-auto my-2.5 sm:hidden" />
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#E5E0D5]">
          <h3 className="text-lg font-bold font-display text-[#1C231D]">
            Mark Vaccine Done
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A635B] hover:bg-[#F2EFE6]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-xl bg-[#FAF8F3] border border-[#E5E0D5] p-3.5">
            <p className="font-bold text-base text-[#1C231D]">{vaccine.name}</p>
            <p className="text-sm text-[#5A635B] mt-0.5">
              {vaccine.stageLabel} · {vaccine.method}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">
                Cost Paid (KES)
              </label>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={costKes}
                onKeyDown={blockNegativeKeys}
                onChange={(e) =>
                  setCostKes(sanitizeNonNegativeNumberString(e.target.value, true))
                }
                placeholder="e.g. 550"
                className="w-full min-h-[52px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 text-xl font-bold font-figures text-[#1C231D]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">
                Date Given
              </label>
              <input
                type="date"
                value={completedDate}
                onChange={(e) => setCompletedDate(e.target.value)}
                className="w-full min-h-[52px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-3 text-base text-[#1C231D]"
              />
            </div>
          </div>

          <p className="text-xs text-[#5A635B]">
            Entering the KES cost automatically adds it to your Vaccines total cost.
          </p>

          <div>
            <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={SCHEMA_LIMITS.notesMax}
              placeholder="e.g. Given early morning"
              className="w-full min-h-[48px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 text-base text-[#1C231D]"
            />
          </div>

          {error && (
            <p className="text-sm font-medium text-[#B91C1C] bg-red-50 border border-red-200 rounded-xl p-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[52px] rounded-xl bg-[#1F5E3B] text-white font-semibold text-base hover:bg-[#17492D] disabled:opacity-60 transition-colors"
          >
            {busy ? 'Saving...' : 'Mark Done & Save Cost'}
          </button>
        </form>
      </div>
    </div>
  );
};

interface AddVaccineSheetProps {
  farmId: string;
  nextOrderIndex: number;
  onClose: () => void;
  onSaved: (msg: string) => void;
}

export const AddVaccineSheet: React.FC<AddVaccineSheetProps> = ({
  farmId,
  nextOrderIndex,
  onClose,
  onSaved,
}) => {
  const [name, setName] = useState('');
  const [scheduledDate, setScheduledDate] = useState(todayIsoDate());
  const [method, setMethod] = useState('Drinking water');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Enter the vaccine or checkup name.');
      return;
    }
    setBusy(true);
    try {
      await addCustomVaccine(farmId, {
        orderIndex: nextOrderIndex,
        name,
        stageLabel: 'Scheduled',
        scheduledDate,
        method,
        notes,
      });
      onSaved('Added to vaccine calendar');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add vaccine.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white border border-[#E5E0D5] shadow-xl">
        <div className="w-10 h-1.5 bg-[#E5E0D5] rounded-full mx-auto my-2.5 sm:hidden" />
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#E5E0D5]">
          <h3 className="text-lg font-bold font-display text-[#1C231D]">Add Vaccine Reminder</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A635B] hover:bg-[#F2EFE6]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">
              Vaccine / Reminder Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={SCHEMA_LIMITS.titleMax}
              placeholder="e.g. Deworming Dose"
              className="w-full min-h-[48px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 text-base text-[#1C231D]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">
                Due Date
              </label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-3 text-base text-[#1C231D]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">Method</label>
              <input
                type="text"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                maxLength={SCHEMA_LIMITS.methodMax}
                className="w-full min-h-[48px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-3 text-base text-[#1C231D]"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#1C231D] mb-1.5">
              Note (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={SCHEMA_LIMITS.notesMax}
              className="w-full min-h-[48px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 text-base text-[#1C231D]"
            />
          </div>

          {error && (
            <p className="text-sm font-medium text-[#B91C1C] bg-red-50 border border-red-200 rounded-xl p-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[52px] rounded-xl bg-[#1F5E3B] text-white font-semibold text-base hover:bg-[#17492D] disabled:opacity-60 transition-colors"
          >
            {busy ? 'Saving...' : 'Add to Calendar'}
          </button>
        </form>
      </div>
    </div>
  );
};
