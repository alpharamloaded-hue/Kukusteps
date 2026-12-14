import React, { useState } from 'react';
import { Minus, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  EggLogDoc,
  EggPeriodType,
  ExpenseCategory,
  ExpenseDoc,
  FarmDoc,
  SCHEMA_LIMITS,
  VaccineDoc,
} from '../types';
import { getUserFriendlyError } from '../lib/firebase';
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
  formatDateShort,
  formatFeedQuantityLabel,
  formatInputWithCommas,
  formatKes,
  parseCommaNumber,
  parseFeedQuantityLabel,
  sanitizeNonNegativeNumberString,
  todayIsoDate,
} from '../lib/poultryStandards';
import {
  ChicksCategoryIcon,
  ExtraCategoryIcon,
  FeedSackIcon,
  MedicineCategoryIcon,
  VaccineCategoryIcon,
} from './ChickenIcons';

interface ExpenseDetailSheetProps {
  farmId: string;
  expense: ExpenseDoc;
  onClose: () => void;
  onEdit: () => void;
  onDeleted: (msg: string) => void;
}

export const ExpenseDetailSheet: React.FC<ExpenseDetailSheetProps> = ({
  farmId,
  expense,
  onClose,
  onEdit,
  onDeleted,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmEdit, setConfirmEdit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleConfirmDelete = async () => {
    setBusy(true);
    setError('');
    try {
      await deleteExpense(farmId, expense.id);
      onDeleted('Cost removed');
      onClose();
    } catch (err) {
      setError(getUserFriendlyError(err, 'Could not delete cost.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4 animate-backdrop-in">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-gradient-to-b from-white to-[#F4F8F4] border-2 border-[#B7C4B8] max-h-[92dvh] flex flex-col shadow-xl animate-sheet-up">
        <div className="w-10 h-1.5 bg-[#B7C4B8] rounded-full mx-auto my-2.5 sm:hidden" />
        <div className="flex items-center justify-between px-5 py-3 border-b-2 border-[#C9D3CA]">
          <h3 className="text-lg font-bold font-display text-[#0A140C]">Purchased Item</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#2F4133] hover:bg-[#E3EAE4]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          <div className="rounded-2xl border-2 border-[#B7C4B8] bg-[#EEF2EE] p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-white border-2 border-[#B7C4B8] flex items-center justify-center shrink-0">
                {expense.category === 'chicks' && <ChicksCategoryIcon className="w-8 h-8" />}
                {expense.category === 'feed' && <FeedSackIcon className="w-8 h-8" />}
                {expense.category === 'vaccine' && <VaccineCategoryIcon className="w-8 h-8" />}
                {expense.category === 'medicine' && <MedicineCategoryIcon className="w-8 h-8" />}
                {expense.category === 'extra' && <ExtraCategoryIcon className="w-8 h-8" />}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#2F4133]">
                  {CATEGORY_LABELS[expense.category]} · {formatDateShort(expense.date)}
                </p>
                <p className="text-lg font-bold text-[#0A140C] break-words">{expense.title}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#C9D3CA] flex items-baseline justify-between gap-3">
              <span className="text-sm font-bold text-[#2F4133]">Amount Paid</span>
              <span className="text-3xl font-extrabold font-figures text-[#0A140C]">
                {formatKes(expense.amountKes)}
              </span>
            </div>

            {expense.quantityLabel && expense.category !== 'medicine' && (
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-[#2F4133]">Quantity</span>
                <span className="font-bold text-[#0A140C]">{expense.quantityLabel}</span>
              </div>
            )}

            {expense.notes && (
              <p className="text-sm font-medium text-[#0A140C] bg-white rounded-xl border-2 border-[#B7C4B8] p-3">
                {expense.notes}
              </p>
            )}
          </div>

          {error && (
            <p className="text-sm font-bold text-[#B91C1C] bg-[#FEF2F2] border-2 border-[#DC2626] rounded-xl p-3">
              {error}
            </p>
          )}

          {confirmDelete ? (
            <div className="rounded-2xl border-2 border-[#DC2626] bg-[#FEF2F2] p-4 space-y-3">
              <p className="text-sm font-extrabold text-[#B91C1C]">
                Are you sure you want to delete &ldquo;{expense.title}&rdquo; ({formatKes(expense.amountKes)})?
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[48px] rounded-xl border-2 border-[#B7C4B8] bg-white text-[#0A140C] font-bold text-sm hover:bg-[#E3EAE4]"
                >
                  No, Keep
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleConfirmDelete}
                  className="min-h-[48px] rounded-xl bg-[#B91C1C] text-white font-bold text-sm hover:bg-red-800 disabled:opacity-60"
                >
                  {busy ? 'Deleting...' : 'Yes, Delete'}
                </button>
              </div>
            </div>
          ) : confirmEdit ? (
            <div className="rounded-2xl border-2 border-[#D97706] bg-[#FEF3C7] p-4 space-y-3">
              <p className="text-sm font-extrabold text-[#0A140C]">
                Are you sure you want to edit this field? Chicks are already bought (
                {expense.title} · {formatKes(expense.amountKes)}).
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmEdit(false)}
                  className="min-h-[48px] rounded-xl border-2 border-[#B7C4B8] bg-white text-[#0A140C] font-bold text-sm hover:bg-[#E3EAE4]"
                >
                  No, Keep
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={onEdit}
                  className="min-h-[48px] rounded-xl bg-[#B45309] text-white font-bold text-sm hover:bg-[#92400E]"
                >
                  Yes, Edit
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  if (expense.category === 'chicks') {
                    setConfirmEdit(true);
                  } else {
                    onEdit();
                  }
                }}
                className="min-h-[54px] rounded-xl bg-[#14532D] text-white font-bold text-base px-4 py-3 hover:bg-[#0E3D20] transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                <Pencil className="w-5 h-5 shrink-0" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="min-h-[54px] rounded-xl border-2 border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] font-bold text-base px-4 py-3 hover:bg-red-100 transition-colors flex items-center justify-center gap-2"
              >
                <Trash2 className="w-5 h-5 shrink-0" />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface ExpenseSheetProps {
  farmId: string;
  editing?: ExpenseDoc | null;
  defaultCategory?: ExpenseCategory;
  chicksAlreadyRecorded?: boolean;
  onClose: () => void;
  onSaved: (msg: string) => void;
}

export const ExpenseSheet: React.FC<ExpenseSheetProps> = ({
  farmId,
  editing,
  defaultCategory = 'feed',
  chicksAlreadyRecorded = false,
  onClose,
  onSaved,
}) => {
  const safeDefaultCategory: ExpenseCategory =
    !editing && chicksAlreadyRecorded && defaultCategory === 'chicks' ? 'feed' : defaultCategory;
  const [category, setCategory] = useState<ExpenseCategory>(
    editing?.category || safeDefaultCategory
  );
  const [title, setTitle] = useState(editing?.title || '');
  const [amountKes, setAmountKes] = useState(
    editing && editing.amountKes > 0 ? formatInputWithCommas(String(editing.amountKes), true) : ''
  );

  const initialFeedQty = parseFeedQuantityLabel(editing?.quantityLabel || '1 sack');
  const [feedQtyText, setFeedQtyText] = useState<string>(String(initialFeedQty.count));
  const [feedQtyUnit, setFeedQtyUnit] = useState<'sacks' | 'kg'>(initialFeedQty.unit);
  const feedQtyCount = Math.max(1, Math.min(5000, Math.floor(parseCommaNumber(feedQtyText) || 1)));

  const initialPerSack =
    editing &&
    editing.category === 'feed' &&
    editing.amountKes > 0 &&
    initialFeedQty.unit === 'sacks'
      ? Math.round(editing.amountKes / initialFeedQty.count)
      : 4300;
  const [feedPricePerSack, setFeedPricePerSack] = useState<string>(
    formatInputWithCommas(String(initialPerSack), true)
  );
  const [feedKgTotalKes, setFeedKgTotalKes] = useState<string>(
    editing && editing.category === 'feed' && editing.amountKes > 0 && initialFeedQty.unit === 'kg'
      ? formatInputWithCommas(String(editing.amountKes), true)
      : ''
  );

  const [quantityLabel, setQuantityLabel] = useState(editing?.quantityLabel || '');
  const [date, setDate] = useState(editing?.date || todayIsoDate());
  const [notes, setNotes] = useState(editing?.notes || '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const categoryHelp: Record<
    ExpenseCategory,
    {
      amountLabel: string;
      amountPlaceholder: string;
      amountHint: string;
      quickAmounts: number[];
      titleLabel: string;
      titlePlaceholder: string;
      titles: string[];
      quantityLabel: string;
      quantityPlaceholder: string;
      notesPlaceholder: string;
    }
  > = {
    chicks: {
      amountLabel: '2. Total Cost Paid for Chicks (KES)',
      amountPlaceholder: 'e.g. 48,000',
      amountHint: 'Write total cash paid for buying the day-old chicks or pullets.',
      quickAmounts: [16000, 32000, 48000],
      titleLabel: '3. Flock / Chicks Type',
      titlePlaceholder: 'e.g. 300 Layer Chicks',
      titles: ['300 Layer Chicks', 'Day-Old Chicks', 'Point-of-Lay Pullets'],
      quantityLabel: 'How Many Chicks',
      quantityPlaceholder: 'e.g. 300 chicks',
      notesPlaceholder: 'e.g. Bought from hatchery or supplier',
    },
    feed: {
      amountLabel: '2. Cost Paid for Feed (KES)',
      amountPlaceholder: 'e.g. 4,300',
      amountHint: 'Usually about KES 4,300 for 1 sack (70 kg) or KES 8,600 for 2 sacks.',
      quickAmounts: [4300, 8600, 12900],
      titleLabel: '4. Which Feed Did You Buy?',
      titlePlaceholder: 'e.g. Chick Mash Starter',
      titles: ['Chick Mash Starter', 'Growers Mash', 'Layers Mash'],
      quantityLabel: 'Feed Quantity',
      quantityPlaceholder: '',
      notesPlaceholder: 'e.g. Bought from local agrovet',
    },
    vaccine: {
      amountLabel: '2. Cost Paid for Vaccine (KES)',
      amountPlaceholder: 'e.g. 500',
      amountHint: 'Write total cash paid for the vaccine dose (usually KES 350 to KES 1,500).',
      quickAmounts: [400, 500, 550, 1000],
      titleLabel: '3. Which Vaccine?',
      titlePlaceholder: 'e.g. Newcastle Booster (Lasota)',
      titles: [
        'Newcastle + IB',
        'Gumboro',
        'Newcastle Booster (Lasota)',
        'Fowl Typhoid',
        'Fowl Pox (Wing Injection)',
      ],
      quantityLabel: 'Birds Covered / Dose Size (Optional)',
      quantityPlaceholder: 'e.g. 300 chicks dose',
      notesPlaceholder: 'e.g. Given in drinking water or vet injection fee',
    },
    medicine: {
      amountLabel: '2. Cost Paid for Medicine (KES)',
      amountPlaceholder: 'e.g. 800',
      amountHint: 'Write total cash paid for vitamins, glucose, antibiotic, or dewormer.',
      quickAmounts: [300, 500, 800, 1200],
      titleLabel: '3. Which Medicine or Vitamin?',
      titlePlaceholder: 'e.g. Multivitamin / Glucose',
      titles: ['Multivitamin / Glucose', 'Antibiotic', 'Dewormer', 'Coccidiosis Treatment'],
      quantityLabel: '',
      quantityPlaceholder: '',
      notesPlaceholder: 'e.g. Mixed in drinking water for 5 days',
    },
    extra: {
      amountLabel: '2. Cost Paid (KES)',
      amountPlaceholder: 'e.g. 3,000',
      amountHint: 'Write total cash paid for charcoal, sawdust, drinkers, chicks, or transport.',
      quickAmounts: [500, 1000, 3000],
      titleLabel: '3. What Item or Service?',
      titlePlaceholder: 'e.g. Charcoal / Brooding Heat',
      titles: [
        'Transport & Miscellaneous',
        'Charcoal / Brooding Heat',
        'Sawdust / Litter',
        'Drinkers / Feeders',
      ],
      quantityLabel: 'How Many / Size (Optional)',
      quantityPlaceholder: 'e.g. 2 sacks or 4 drinkers',
      notesPlaceholder: 'e.g. For brooder warmth or poultry house',
    },
  };

  const help = categoryHelp[category];
  const dialPresets = feedQtyUnit === 'sacks' ? [1, 2, 3, 4, 5, 6, 8, 10] : [1, 5, 10, 25, 50, 70];
  const parsedPricePerSack = parseCommaNumber(feedPricePerSack);
  const validPricePerSack = !Number.isNaN(parsedPricePerSack) && parsedPricePerSack >= 0 ? parsedPricePerSack : 0;
  const calculatedFeedSackTotal = Math.round(validPricePerSack * feedQtyCount);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    let numAmount: number;
    if (category === 'feed' && feedQtyUnit === 'sacks') {
      if (!feedPricePerSack.trim() || Number.isNaN(parsedPricePerSack) || parsedPricePerSack < 0) {
        setError('Please enter the price per sack in KES.');
        return;
      }
      numAmount = calculatedFeedSackTotal;
    } else if (category === 'feed' && feedQtyUnit === 'kg') {
      numAmount = parseCommaNumber(feedKgTotalKes);
      if (!feedKgTotalKes.trim() || Number.isNaN(numAmount) || numAmount < 0) {
        setError('Please enter the total cost paid for the feed in KES.');
        return;
      }
    } else {
      numAmount = parseCommaNumber(amountKes);
      if (!amountKes.trim() || Number.isNaN(numAmount) || numAmount < 0) {
        setError('Please enter the cost in KES.');
        return;
      }
    }
    const finalTitle = title.trim() || `${CATEGORY_LABELS[category]} Purchase`;
    const finalQuantityLabel =
      category === 'feed'
        ? formatFeedQuantityLabel(feedQtyCount, feedQtyUnit)
        : category === 'medicine'
          ? ''
          : quantityLabel;

    setBusy(true);
    try {
      await addOrUpdateExpense(farmId, {
        id: editing?.id,
        baseVersion: editing?.editVersion ?? 1,
        category,
        title: finalTitle,
        amountKes: numAmount,
        quantityLabel: finalQuantityLabel,
        date,
        notes,
        needsCostReview: false,
      });
      onSaved(editing ? 'Cost updated' : `Saved KES ${Math.round(numAmount).toLocaleString('en-KE')}`);
      onClose();
    } catch (err) {
      setError(getUserFriendlyError(err, 'Could not save cost.'));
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
      setError(getUserFriendlyError(err, 'Could not delete cost.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4 animate-backdrop-in">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-gradient-to-b from-white to-[#F4F8F4] border-2 border-[#B7C4B8] max-h-[92dvh] flex flex-col shadow-xl animate-sheet-up">
        <div className="w-10 h-1.5 bg-[#B7C4B8] rounded-full mx-auto my-2.5 sm:hidden" />
        <div className="flex items-center justify-between px-5 py-3 border-b-2 border-[#C9D3CA]">
          <h3 className="text-lg font-bold font-display text-[#0A140C]">
            {editing
              ? editing.category === 'chicks'
                ? 'Edit Chicks Cost'
                : 'Edit Farm Cost'
              : 'Add Farm Cost'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#2F4133] hover:bg-[#E3EAE4]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 overflow-y-auto">
          {editing?.category === 'chicks' ? (
            <div className="rounded-xl border-2 border-[#B7C4B8] bg-[#EEF2EE] px-4 py-3 flex items-center gap-3">
              <span className="h-9 w-9 rounded-lg bg-white border border-[#B7C4B8] flex items-center justify-center shrink-0">
                <ChicksCategoryIcon className="w-6 h-6" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-[#0A140C]">Chicks Purchase (Editing)</p>
                <p className="text-xs font-medium text-[#2F4133]">{CATEGORY_HINTS.chicks}</p>
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-bold text-[#0A140C] mb-2">
                1. Pick Category
              </label>
              <div
                className={`grid grid-cols-2 ${
                  chicksAlreadyRecorded && !editing ? 'sm:grid-cols-4' : 'sm:grid-cols-3'
                } gap-2`}
              >
                {(
                  (chicksAlreadyRecorded && !editing
                    ? ['feed', 'vaccine', 'medicine', 'extra']
                    : ['feed', 'vaccine', 'medicine', 'extra', 'chicks']) as ExpenseCategory[]
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[54px] rounded-xl text-sm font-bold border-2 transition-colors px-2.5 py-2 flex items-center justify-center gap-2 ${
                      category === cat
                        ? 'bg-[#14532D] text-white border-[#14532D]'
                        : 'bg-[#EEF2EE] text-[#0A140C] border-[#B7C4B8] hover:bg-[#E3EAE4]'
                    }`}
                  >
                    <span className="h-7 w-7 rounded-lg bg-white flex items-center justify-center shrink-0">
                      {cat === 'chicks' && <ChicksCategoryIcon className="w-5 h-5" />}
                      {cat === 'feed' && <FeedSackIcon className="w-5 h-5" />}
                      {cat === 'vaccine' && <VaccineCategoryIcon className="w-5 h-5" />}
                      {cat === 'medicine' && <MedicineCategoryIcon className="w-5 h-5" />}
                      {cat === 'extra' && <ExtraCategoryIcon className="w-5 h-5" />}
                    </span>
                    <span>{CATEGORY_LABELS[cat]}</span>
                  </button>
                ))}
              </div>
              <p className="text-xs font-medium text-[#2F4133] mt-1.5">{CATEGORY_HINTS[category]}</p>
            </div>
          )}

          {category === 'feed' ? (
            <>
              {/* 2. Feed Quantity (Dial 1+) — shown ABOVE cost */}
              <div className="rounded-2xl border-2 border-[#B7C4B8] bg-[#EEF2EE] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-bold text-[#0A140C]">
                    2. Feed Quantity (Dial 1+)
                  </label>
                  <div className="inline-flex rounded-lg bg-[#D3DDD4] border border-[#B7C4B8] p-0.5">
                    <button
                      type="button"
                      onClick={() => setFeedQtyUnit('sacks')}
                      className={`min-h-[34px] px-3 rounded-md text-xs font-bold transition-colors ${
                        feedQtyUnit === 'sacks'
                          ? 'bg-[#14532D] text-white shadow-xs'
                          : 'text-[#2F4133]'
                      }`}
                    >
                      Sacks
                    </button>
                    <button
                      type="button"
                      onClick={() => setFeedQtyUnit('kg')}
                      className={`min-h-[34px] px-3 rounded-md text-xs font-bold transition-colors ${
                        feedQtyUnit === 'kg'
                          ? 'bg-[#14532D] text-white shadow-xs'
                          : 'text-[#2F4133]'
                      }`}
                    >
                      kg
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 bg-white rounded-xl border-2 border-[#8FA392] p-2">
                  <button
                    type="button"
                    disabled={feedQtyCount <= 1}
                    onClick={() => setFeedQtyText(String(Math.max(1, feedQtyCount - 1)))}
                    className="min-h-[52px] min-w-[56px] rounded-xl bg-[#E3EAE4] border-2 border-[#B7C4B8] hover:bg-[#D3DDD4] disabled:opacity-40 flex items-center justify-center text-[#0A140C] transition-colors"
                    aria-label="Decrease feed quantity"
                  >
                    <Minus className="w-6 h-6" />
                  </button>

                  <div className="flex items-baseline justify-center gap-2 min-w-0">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={feedQtyText}
                      onKeyDown={blockNegativeKeys}
                      onChange={(e) => setFeedQtyText(formatInputWithCommas(e.target.value, false))}
                      onBlur={() => setFeedQtyText(formatInputWithCommas(String(feedQtyCount), false))}
                      aria-label="Feed quantity number"
                      className="w-20 text-center text-3xl font-extrabold font-figures text-[#14532D] bg-transparent focus:outline-none"
                    />
                    <span className="text-base font-bold text-[#2F4133]">
                      {feedQtyUnit === 'kg' ? 'kg' : feedQtyCount === 1 ? 'sack' : 'sacks'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setFeedQtyText(String(Math.min(5000, feedQtyCount + 1)))}
                    className="min-h-[52px] min-w-[56px] rounded-xl bg-[#14532D] hover:bg-[#0E3D20] flex items-center justify-center text-white transition-colors"
                    aria-label="Increase feed quantity"
                  >
                    <Plus className="w-6 h-6" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {dialPresets.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setFeedQtyText(String(num))}
                      className={`min-h-[40px] min-w-[44px] px-2.5 rounded-lg text-sm font-extrabold font-figures transition-colors shrink-0 border-2 ${
                        feedQtyCount === num
                          ? 'bg-[#14532D] text-white border-[#14532D]'
                          : 'bg-white border-[#B7C4B8] text-[#0A140C] hover:bg-[#E3EAE4]'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Feed Price & Auto-Calculated Total Cost */}
              {feedQtyUnit === 'sacks' ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-bold text-[#0A140C] mb-1">
                      3. Price per 1 Sack (KES)
                    </label>
                    <p className="text-xs font-medium text-[#2F4133] mb-1.5">
                      Already set to KES 4,300 per sack — type a new price only if it changed.
                    </p>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={feedPricePerSack}
                      onKeyDown={blockNegativeKeys}
                      onChange={(e) => setFeedPricePerSack(formatInputWithCommas(e.target.value, true))}
                      placeholder="4,300"
                      className="w-full min-h-[54px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-2xl font-extrabold font-figures text-[#0A140C] focus:outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#14532D]/20"
                    />
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className="text-xs font-bold text-[#2F4133]">Quick tap:</span>
                      {[4200, 4300, 4400, 4500].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setFeedPricePerSack(formatInputWithCommas(String(amt), false))}
                          className="min-h-[36px] px-3 py-1 rounded-lg bg-[#E3EAE4] border border-[#B7C4B8] text-xs font-extrabold font-figures text-[#14532D] hover:bg-[#14532D] hover:text-white transition-colors"
                        >
                          KES {amt.toLocaleString('en-KE')}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border-2 border-[#14532D] bg-[#E3EAE4] px-4 py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-[#2F4133]">Total Feed Cost</p>
                      <p className="text-xs font-semibold text-[#2F4133] font-figures">
                        {feedQtyCount} {feedQtyCount === 1 ? 'sack' : 'sacks'} × KES{' '}
                        {Math.round(validPricePerSack).toLocaleString('en-KE')}
                      </p>
                    </div>
                    <span className="text-3xl font-extrabold font-figures text-[#14532D]">
                      KES {calculatedFeedSackTotal.toLocaleString('en-KE')}
                    </span>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-bold text-[#0A140C] mb-1">
                    3. Total Cost Paid for {feedQtyCount} kg (KES)
                  </label>
                  <p className="text-xs font-medium text-[#2F4133] mb-1.5">
                    Write total cash paid for {feedQtyCount} kg of loose feed.
                  </p>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={feedKgTotalKes}
                    onKeyDown={blockNegativeKeys}
                    onChange={(e) => setFeedKgTotalKes(formatInputWithCommas(e.target.value, true))}
                    placeholder="e.g. 650"
                    className="w-full min-h-[54px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-2xl font-extrabold font-figures text-[#0A140C] focus:outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#14532D]/20"
                  />
                </div>
              )}

              {/* 4. Which Feed Did You Buy? */}
              <div>
                <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
                  {help.titleLabel}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={SCHEMA_LIMITS.titleMax}
                  placeholder={help.titlePlaceholder}
                  className="w-full min-h-[48px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-base font-medium text-[#0A140C] focus:outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#14532D]/20"
                />
                <div className="flex flex-wrap gap-2 mt-2">
                  {help.titles.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setTitle(suggestion)}
                      className="min-h-[36px] px-3 py-1 rounded-lg bg-[#E3EAE4] border border-[#B7C4B8] text-xs font-bold text-[#0A140C] hover:bg-[#B7C4B8]/40 transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-sm font-bold text-[#0A140C] mb-1">
                  {help.amountLabel}
                </label>
                <p className="text-xs font-medium text-[#2F4133] mb-1.5">{help.amountHint}</p>
                <input
                  type="text"
                  inputMode="decimal"
                  value={amountKes}
                  onKeyDown={blockNegativeKeys}
                  onChange={(e) => setAmountKes(formatInputWithCommas(e.target.value, true))}
                  placeholder={help.amountPlaceholder}
                  className="w-full min-h-[54px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-2xl font-extrabold font-figures text-[#0A140C] focus:outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#14532D]/20"
                />
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="text-xs font-bold text-[#2F4133]">Quick tap:</span>
                  {help.quickAmounts.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setAmountKes(formatInputWithCommas(String(amt), false))}
                      className="min-h-[36px] px-3 py-1 rounded-lg bg-[#E3EAE4] border border-[#B7C4B8] text-xs font-extrabold font-figures text-[#14532D] hover:bg-[#14532D] hover:text-white transition-colors"
                    >
                      KES {amt.toLocaleString('en-KE')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
                  {help.titleLabel}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={SCHEMA_LIMITS.titleMax}
                  placeholder={help.titlePlaceholder}
                  className="w-full min-h-[48px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-base font-medium text-[#0A140C] focus:outline-none focus:border-[#14532D] focus:ring-2 focus:ring-[#14532D]/20"
                />
                <div className="flex flex-wrap gap-2 mt-2">
                  {help.titles.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setTitle(suggestion)}
                      className="min-h-[36px] px-3 py-1 rounded-lg bg-[#E3EAE4] border border-[#B7C4B8] text-xs font-bold text-[#0A140C] hover:bg-[#B7C4B8]/40 transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>

              {category !== 'medicine' && (
                <div>
                  <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
                    {help.quantityLabel}
                  </label>
                  <input
                    type="text"
                    value={quantityLabel}
                    onChange={(e) => setQuantityLabel(e.target.value)}
                    maxLength={SCHEMA_LIMITS.quantityLabelMax}
                    placeholder={help.quantityPlaceholder}
                    className="w-full min-h-[48px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-base font-medium text-[#0A140C]"
                  />
                </div>
              )}
            </>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-bold text-[#0A140C] mb-1.5">Date Bought</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-base font-medium text-[#0A140C]"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
                Short Note (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={SCHEMA_LIMITS.notesMax}
                placeholder={help.notesPlaceholder}
                className="w-full min-h-[48px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-base font-medium text-[#0A140C]"
              />
            </div>
          </div>

          {error && (
            <p className="text-sm font-bold text-[#B91C1C] bg-[#FEF2F2] border-2 border-[#DC2626] rounded-xl p-3">
              {error}
            </p>
          )}

          {confirmDelete && editing ? (
            <div className="rounded-2xl border-2 border-[#DC2626] bg-[#FEF2F2] p-4 space-y-3">
              <p className="text-sm font-extrabold text-[#B91C1C]">
                Are you sure you want to delete &ldquo;{editing.title}&rdquo; ({formatKes(editing.amountKes)})?
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[48px] rounded-xl border-2 border-[#B7C4B8] bg-white text-[#0A140C] font-bold text-sm hover:bg-[#E3EAE4]"
                >
                  No, Keep
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDelete}
                  className="min-h-[48px] rounded-xl bg-[#B91C1C] text-white font-bold text-sm hover:bg-red-800 disabled:opacity-60"
                >
                  {busy ? 'Deleting...' : 'Yes, Delete'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 pt-2">
              {editing && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[52px] px-4 rounded-xl border-2 border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] hover:bg-red-100 font-bold flex items-center gap-2 shrink-0"
                >
                  <Trash2 className="w-5 h-5" />
                  <span>Delete</span>
                </button>
              )}
              <button
                type="submit"
                disabled={busy}
                className="flex-1 min-h-[52px] rounded-xl bg-[#14532D] text-white font-bold text-base hover:bg-[#0E3D20] disabled:opacity-60 transition-colors shadow-xs"
              >
                {busy ? 'Saving...' : editing ? 'Save Changes' : 'Save Cost'}
              </button>
            </div>
          )}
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
    const num = Math.floor(parseCommaNumber(countDied));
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
      onSaved(`Recorded ${num} chick ${num === 1 ? 'loss' : 'losses'}`);
      onClose();
    } catch (err) {
      setError(getUserFriendlyError(err, 'Could not save loss.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4 animate-backdrop-in">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-gradient-to-b from-white to-[#F4F8F4] border-2 border-[#B7C4B8] shadow-xl animate-sheet-up">
        <div className="w-10 h-1.5 bg-[#B7C4B8] rounded-full mx-auto my-2.5 sm:hidden" />
        <div className="flex items-center justify-between px-5 py-3 border-b-2 border-[#C9D3CA]">
          <h3 className="text-lg font-bold font-display text-[#0A140C]">Record Chick Loss</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#2F4133] hover:bg-[#E3EAE4]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
                How many died?
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={countDied}
                onKeyDown={blockNegativeKeys}
                onChange={(e) => setCountDied(formatInputWithCommas(e.target.value, false))}
                className="w-full min-h-[52px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-2xl font-extrabold font-figures text-[#0A140C]"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#0A140C] mb-1.5">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[52px] rounded-xl border-2 border-[#8FA392] bg-white px-3 text-base font-medium text-[#0A140C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#0A140C] mb-1.5">Reason</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={SCHEMA_LIMITS.reasonMax}
              placeholder="e.g. Stumbling / suffocation"
              className="w-full min-h-[48px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-base font-medium text-[#0A140C]"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {quickReasons.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-[#E3EAE4] border border-[#B7C4B8] text-xs font-bold text-[#0A140C] hover:bg-[#B7C4B8]/40"
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-sm font-bold text-[#B91C1C] bg-[#FEF2F2] border-2 border-[#DC2626] rounded-xl p-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[52px] rounded-xl bg-[#B91C1C] text-white font-bold text-base hover:bg-red-800 disabled:opacity-60 transition-colors"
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
  const [traysCount, setTraysCount] = useState(
    editing ? formatInputWithCommas(String(editing.traysCount), false) : '1'
  );
  const [looseEggs, setLooseEggs] = useState(editing ? String(editing.looseEggs) : '0');
  const [pricePerTray, setPricePerTray] = useState(
    formatInputWithCommas(String(editing?.pricePerTrayKes ?? (farm.trayPriceKes || 380)), false)
  );
  const [date, setDate] = useState(editing?.date || todayIsoDate());
  const [notes, setNotes] = useState(editing?.notes || '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const previewIncome = Math.round(
    ((parseCommaNumber(traysCount) || 0) + (Number(looseEggs) || 0) / 30) *
      (parseCommaNumber(pricePerTray) || 0)
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const t = Math.floor(parseCommaNumber(traysCount) || 0);
    const l = Math.floor(Number(looseEggs) || 0);
    const p = parseCommaNumber(pricePerTray) || 0;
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
        baseVersion: editing?.editVersion ?? 1,
        date,
        periodType,
        traysCount: t,
        looseEggs: l,
        pricePerTrayKes: p,
        notes,
      });
      onSaved(editing ? 'Egg record updated' : `Saved ${t} tray(s) of eggs`);
      onClose();
    } catch (err) {
      setError(getUserFriendlyError(err, 'Could not save eggs.'));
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
      setError(getUserFriendlyError(err, 'Could not delete.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4 animate-backdrop-in">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-gradient-to-b from-white to-[#F4F8F4] border-2 border-[#B7C4B8] max-h-[92dvh] flex flex-col shadow-xl animate-sheet-up">
        <div className="w-10 h-1.5 bg-[#B7C4B8] rounded-full mx-auto my-2.5 sm:hidden" />
        <div className="flex items-center justify-between px-5 py-3 border-b-2 border-[#C9D3CA]">
          <h3 className="text-lg font-bold font-display text-[#0A140C]">
            {editing ? 'Edit Egg Collection' : 'Record Eggs Collected'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#2F4133] hover:bg-[#E3EAE4]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-sm font-bold text-[#0A140C] mb-2">
              Recording Type
            </label>
            <div className="grid grid-cols-2 gap-2 p-1.5 bg-[#E3EAE4] border border-[#B7C4B8] rounded-xl">
              <button
                type="button"
                onClick={() => setPeriodType('daily')}
                className={`min-h-[44px] rounded-lg text-sm font-bold transition-colors ${
                  periodType === 'daily'
                    ? 'bg-[#14532D] text-white shadow-xs'
                    : 'text-[#2F4133] hover:text-[#0A140C]'
                }`}
              >
                Daily Collection
              </button>
              <button
                type="button"
                onClick={() => setPeriodType('weekly')}
                className={`min-h-[44px] rounded-lg text-sm font-bold transition-colors ${
                  periodType === 'weekly'
                    ? 'bg-[#14532D] text-white shadow-xs'
                    : 'text-[#2F4133] hover:text-[#0A140C]'
                }`}
              >
                Weekly Total
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
                Full Trays (30 eggs each)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={traysCount}
                onKeyDown={blockNegativeKeys}
                onChange={(e) => setTraysCount(formatInputWithCommas(e.target.value, false))}
                className="w-full min-h-[52px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-2xl font-extrabold font-figures text-[#0A140C]"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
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
                className="w-full min-h-[52px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-2xl font-extrabold font-figures text-[#0A140C]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
                Price per Tray (KES)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={pricePerTray}
                onKeyDown={blockNegativeKeys}
                onChange={(e) => setPricePerTray(formatInputWithCommas(e.target.value, false))}
                className="w-full min-h-[48px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-base font-bold font-figures text-[#0A140C]"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#0A140C] mb-1.5">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border-2 border-[#8FA392] bg-white px-3 text-base font-medium text-[#0A140C]"
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#EEF2EE] border-2 border-[#B7C4B8] p-3.5 flex items-center justify-between">
            <span className="text-sm font-bold text-[#2F4133]">Estimated Value</span>
            <span className="text-2xl font-extrabold font-figures text-[#14532D]">
              KES {previewIncome.toLocaleString('en-KE')}
            </span>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
              Note (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={SCHEMA_LIMITS.eggNotesMax}
              placeholder="e.g. Sold 5 trays to local shop"
              className="w-full min-h-[48px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-base font-medium text-[#0A140C]"
            />
          </div>

          {error && (
            <p className="text-sm font-bold text-[#B91C1C] bg-[#FEF2F2] border-2 border-[#DC2626] rounded-xl p-3">
              {error}
            </p>
          )}

          {confirmDelete && editing ? (
            <div className="rounded-2xl border-2 border-[#DC2626] bg-[#FEF2F2] p-4 space-y-3">
              <p className="text-sm font-extrabold text-[#B91C1C]">
                Are you sure you want to delete this egg record ({editing.traysCount} tray(s) on{' '}
                {formatDateShort(editing.date)})?
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[48px] rounded-xl border-2 border-[#B7C4B8] bg-white text-[#0A140C] font-bold text-sm hover:bg-[#E3EAE4]"
                >
                  No, Keep
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDelete}
                  className="min-h-[48px] rounded-xl bg-[#B91C1C] text-white font-bold text-sm hover:bg-red-800 disabled:opacity-60"
                >
                  {busy ? 'Deleting...' : 'Yes, Delete'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 pt-2">
              {editing && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[52px] px-4 rounded-xl border-2 border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] hover:bg-red-100 font-bold flex items-center gap-2"
                >
                  <Trash2 className="w-5 h-5" />
                  <span>Delete</span>
                </button>
              )}
              <button
                type="submit"
                disabled={busy}
                className="flex-1 min-h-[52px] rounded-xl bg-[#14532D] text-white font-bold text-base hover:bg-[#0E3D20] disabled:opacity-60 transition-colors shadow-xs"
              >
                {busy ? 'Saving...' : 'Save Eggs'}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

interface CompleteVaccineSheetProps {
  farmId: string;
  vaccine: VaccineDoc;
  existingVaccineExpense?: ExpenseDoc | null;
  onClose: () => void;
  onSaved: (msg: string) => void;
}

export const CompleteVaccineSheet: React.FC<CompleteVaccineSheetProps> = ({
  farmId,
  vaccine,
  existingVaccineExpense = null,
  onClose,
  onSaved,
}) => {
  const [completedDate, setCompletedDate] = useState(
    vaccine.completedDate || todayIsoDate()
  );
  const [costKes, setCostKes] = useState(
    vaccine.costKes > 0 ? formatInputWithCommas(String(vaccine.costKes), true) : ''
  );
  const [notes, setNotes] = useState(vaccine.notes || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsedCost = costKes.trim() ? parseCommaNumber(costKes) : 0;
    if (Number.isNaN(parsedCost) || parsedCost < 0) {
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
        notes,
        existingVaccineExpense
      );
      onSaved(`${vaccine.name} marked done!`);
      onClose();
    } catch (err) {
      setError(getUserFriendlyError(err, 'Could not update vaccine.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4 animate-backdrop-in">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-gradient-to-b from-white to-[#F4F8F4] border-2 border-[#B7C4B8] shadow-xl animate-sheet-up">
        <div className="w-10 h-1.5 bg-[#B7C4B8] rounded-full mx-auto my-2.5 sm:hidden" />
        <div className="flex items-center justify-between px-5 py-3 border-b-2 border-[#C9D3CA]">
          <h3 className="text-lg font-bold font-display text-[#0A140C]">
            Mark Vaccine Done
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#2F4133] hover:bg-[#E3EAE4]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-xl bg-[#EEF2EE] border-2 border-[#B7C4B8] p-3.5">
            <p className="font-bold text-base text-[#0A140C]">{vaccine.name}</p>
            <p className="text-sm font-medium text-[#2F4133] mt-0.5">
              {vaccine.stageLabel} · {vaccine.method}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
                Cost Paid (KES)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={costKes}
                onKeyDown={blockNegativeKeys}
                onChange={(e) => setCostKes(formatInputWithCommas(e.target.value, true))}
                placeholder="e.g. 500"
                className="w-full min-h-[52px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-xl font-extrabold font-figures text-[#0A140C]"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
                Date Given
              </label>
              <input
                type="date"
                value={completedDate}
                onChange={(e) => setCompletedDate(e.target.value)}
                className="w-full min-h-[52px] rounded-xl border-2 border-[#8FA392] bg-white px-3 text-base font-medium text-[#0A140C]"
              />
            </div>
          </div>

          <p className="text-xs font-medium text-[#2F4133]">
            Typical vaccine dose cost is KES 350 – 1,500. Entering the cost automatically adds it to
            your Vaccines total.
          </p>

          <div>
            <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={SCHEMA_LIMITS.notesMax}
              placeholder="e.g. Given early morning"
              className="w-full min-h-[48px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-base font-medium text-[#0A140C]"
            />
          </div>

          {error && (
            <p className="text-sm font-bold text-[#B91C1C] bg-[#FEF2F2] border-2 border-[#DC2626] rounded-xl p-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[52px] rounded-xl bg-[#14532D] text-white font-bold text-base hover:bg-[#0E3D20] disabled:opacity-60 transition-colors shadow-xs"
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
      setError(getUserFriendlyError(err, 'Could not add vaccine.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4 animate-backdrop-in">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-gradient-to-b from-white to-[#F4F8F4] border-2 border-[#B7C4B8] shadow-xl animate-sheet-up">
        <div className="w-10 h-1.5 bg-[#B7C4B8] rounded-full mx-auto my-2.5 sm:hidden" />
        <div className="flex items-center justify-between px-5 py-3 border-b-2 border-[#C9D3CA]">
          <h3 className="text-lg font-bold font-display text-[#0A140C]">Add Vaccine Reminder</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#2F4133] hover:bg-[#E3EAE4]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
              Vaccine / Reminder Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={SCHEMA_LIMITS.titleMax}
              placeholder="e.g. Deworming Dose"
              className="w-full min-h-[48px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-base font-medium text-[#0A140C]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
                Due Date
              </label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border-2 border-[#8FA392] bg-white px-3 text-base font-medium text-[#0A140C]"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#0A140C] mb-1.5">Method</label>
              <input
                type="text"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                maxLength={SCHEMA_LIMITS.methodMax}
                className="w-full min-h-[48px] rounded-xl border-2 border-[#8FA392] bg-white px-3 text-base font-medium text-[#0A140C]"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-[#0A140C] mb-1.5">
              Note (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={SCHEMA_LIMITS.notesMax}
              className="w-full min-h-[48px] rounded-xl border-2 border-[#8FA392] bg-white px-4 text-base font-medium text-[#0A140C]"
            />
          </div>

          {error && (
            <p className="text-sm font-bold text-[#B91C1C] bg-[#FEF2F2] border-2 border-[#DC2626] rounded-xl p-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[52px] rounded-xl bg-[#14532D] text-white font-bold text-base hover:bg-[#0E3D20] disabled:opacity-60 transition-colors shadow-xs"
          >
            {busy ? 'Saving...' : 'Add to Calendar'}
          </button>
        </form>
      </div>
    </div>
  );
};
