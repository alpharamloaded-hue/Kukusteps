import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  MinusCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import { EggLogDoc, ExpenseCategory, ExpenseDoc, FarmDoc, MortalityLogDoc } from '../types';
import {
  CATEGORY_LABELS,
  formatDateShort,
  formatKes,
  getFlockAgeAndStage,
} from '../lib/poultryStandards';
import {
  ChickIcon,
  ChicksCategoryIcon,
  ExtraCategoryIcon,
  FeedSackIcon,
  MedicineCategoryIcon,
  VaccineCategoryIcon,
} from './ChickenIcons';
import { deleteMortalityLog } from '../lib/farmService';

const renderCategoryIcon = (cat: ExpenseCategory, sizeClass = 'w-6 h-6') => {
  switch (cat) {
    case 'chicks':
      return <ChicksCategoryIcon className={sizeClass} />;
    case 'feed':
      return <FeedSackIcon className={sizeClass} />;
    case 'vaccine':
      return <VaccineCategoryIcon className={sizeClass} />;
    case 'medicine':
      return <MedicineCategoryIcon className={sizeClass} />;
    case 'extra':
      return <ExtraCategoryIcon className={sizeClass} />;
  }
};

const CATEGORY_ICON_BG: Record<ExpenseCategory, string> = {
  chicks: 'bg-[#FEF9E7] border-[#E5DEC9]',
  feed: 'bg-[#FFFBF0] border-[#E5DEC9]',
  vaccine: 'bg-[#F2F7F3] border-[#D0DDD2]',
  medicine: 'bg-[#FDF4F4] border-[#EAD3D3]',
  extra: 'bg-[#F2F7F7] border-[#CFE0DF]',
};

interface HomeTabProps {
  farm: FarmDoc;
  expenses: ExpenseDoc[];
  eggLogs: EggLogDoc[];
  mortalityLogs: MortalityLogDoc[];
  onOpenAddCost: (category?: ExpenseCategory) => void;
  onOpenEditCost: (expense: ExpenseDoc) => void;
  onInspectCost: (expense: ExpenseDoc) => void;
  onOpenRecordLoss: () => void;
  onGoToCosts: () => void;
  onGoToFeed: () => void;
  onGoToEggs: () => void;
  onToast: (msg: string) => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  farm,
  expenses,
  eggLogs,
  mortalityLogs,
  onOpenAddCost,
  onOpenEditCost,
  onInspectCost,
  onOpenRecordLoss,
  onGoToCosts,
  onGoToFeed,
  onGoToEggs,
  onToast,
}) => {
  const [recentTab, setRecentTab] = useState<'costs' | 'losses'>('costs');
  const [confirmingLossId, setConfirmingLossId] = useState<string | null>(null);
  const [deletingLossId, setDeletingLossId] = useState<string | null>(null);

  const calc = useMemo(
    () => getFlockAgeAndStage(farm.arrivalDate, farm.currentLiveChicks),
    [farm.arrivalDate, farm.currentLiveChicks]
  );

  const totalSpent = useMemo(
    () => expenses.reduce((sum, exp) => sum + exp.amountKes, 0),
    [expenses]
  );

  const eggTotals = useMemo(() => {
    const trays = eggLogs.reduce((sum, item) => sum + item.traysCount, 0);
    const loose = eggLogs.reduce((sum, item) => sum + item.looseEggs, 0);
    const totalTrays = trays + Math.floor(loose / 30);
    const income = eggLogs.reduce((sum, item) => sum + item.totalIncomeKes, 0);
    return { totalTrays, income };
  }, [eggLogs]);

  const pendingCostItems = useMemo(
    () => expenses.filter((e) => e.needsCostReview || (e.category === 'feed' && e.amountKes === 0)),
    [expenses]
  );

  const totalDied = Math.max(0, farm.initialChicks - farm.currentLiveChicks);
  const lossPct =
    farm.initialChicks > 0 ? Math.round((totalDied / farm.initialChicks) * 100) : 0;
  const costPerBird =
    farm.currentLiveChicks > 0 ? totalSpent / farm.currentLiveChicks : 0;

  const recentExpenses = useMemo(
    () => [...expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
    [expenses]
  );

  const sortedMortality = useMemo(
    () => [...mortalityLogs].sort((a, b) => b.date.localeCompare(a.date)),
    [mortalityLogs]
  );

  const handleDeleteMortality = async (log: MortalityLogDoc) => {
    setDeletingLossId(log.id);
    try {
      await deleteMortalityLog(farm, log);
      setConfirmingLossId(null);
      onToast(`Restored ${log.countDied} bird(s) to live count`);
    } finally {
      setDeletingLossId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Pending Cost Review Banner */}
      {pendingCostItems.length > 0 && (
        <button
          type="button"
          onClick={() => onOpenEditCost(pendingCostItems[0])}
          className="w-full text-left rounded-2xl border border-[#E5C98B] bg-gradient-to-r from-[#FFFDF5] via-[#FEF6D8] to-[#FDEBB2] p-4 flex items-center justify-between gap-3 hover:brightness-[0.98] hover:-translate-y-0.5 active:scale-[0.99] transition-all shadow-[0_6px_18px_-6px_rgba(180,83,9,0.14),0_2px_6px_-2px_rgba(15,26,18,0.05)] ring-1 ring-inset ring-white/75"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-[#B45309] shrink-0 mt-0.5" />
            <div>
              <p className="text-base font-bold text-[#0F1A12]">
                Add price for {pendingCostItems[0].title}
              </p>
              <p className="text-sm font-medium text-[#425446]">
                {formatDateShort(pendingCostItems[0].date)} · Tap here to enter exact KES paid
              </p>
            </div>
          </div>
          <ChevronRight className="w-6 h-6 text-[#B45309] shrink-0" />
        </button>
      )}

      {/* Compact, Informative Bird Age Strip */}
      <motion.button
        type="button"
        onClick={onGoToFeed}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        whileTap={{ scale: 0.99 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full text-left rounded-2xl border border-[#C6DBC9] bg-gradient-to-r from-[#FFFDF7] via-white to-[#EAF5EC] px-3.5 py-2.5 sm:px-4 sm:py-3 hover:to-[#E0F0E3] hover:-translate-y-0.5 transition-all flex items-center justify-between gap-3 shadow-[0_6px_18px_-6px_rgba(15,26,18,0.09),0_2px_6px_-2px_rgba(20,83,45,0.04)] ring-1 ring-inset ring-white/80"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#FEF9E3] to-[#FDE68A] border border-[#E5C98B] flex items-center justify-center shrink-0 shadow-2xs">
            <ChickIcon className="w-7 h-7" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="text-base sm:text-lg font-extrabold font-figures text-[#0F1A12] leading-tight">
                {calc.completedWeeks} {calc.completedWeeks === 1 ? 'wk' : 'wks'}, {calc.remainderDays}{' '}
                {calc.remainderDays === 1 ? 'day' : 'days'} old
              </span>
              <span className="text-xs sm:text-sm font-bold text-[#92400E] font-figures">
                · Week {calc.currentWeekNumber} (Day {calc.ageDays}) · {farm.name}
              </span>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#14532D] leading-snug mt-0.5">
              {calc.stageName} · {calc.feedType} · Arrived {formatDateShort(farm.arrivalDate)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="hidden sm:inline text-xs font-bold text-[#14532D] whitespace-nowrap">
            Feed Guide
          </span>
          <span
            className="h-8 w-8 rounded-full bg-gradient-to-br from-[#1B6E3D] to-[#14532D] text-white flex items-center justify-center shrink-0 shadow-2xs"
            aria-hidden="true"
          >
            <ChevronRight className="w-4 h-4" />
          </span>
        </div>
      </motion.button>

      {/* Simple, High-Readability Hero Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Column: Simple Total Money Spent Card */}
        <div className="lg:col-span-6 flex flex-col">
          <motion.button
            type="button"
            onClick={onGoToCosts}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            whileTap={{ scale: 0.99 }}
            transition={{ duration: 0.24, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
            className="w-full h-full text-left bg-gradient-to-br from-white via-[#FCFDFB] to-[#EEF5EE] border border-[#C6DBC9] rounded-3xl p-5 sm:p-6 hover:border-[#14532D] hover:to-[#E4EFE5] hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-8px_rgba(15,26,18,0.12),0_4px_10px_-3px_rgba(20,83,45,0.06)] transition-all flex flex-col justify-between gap-5 shadow-[0_6px_18px_-6px_rgba(15,26,18,0.09),0_2px_6px_-2px_rgba(20,83,45,0.04)] ring-1 ring-inset ring-white/80"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-base sm:text-lg font-bold text-[#425446]">Total money spent</p>
                <p className="text-[44px] sm:text-5xl font-extrabold font-figures text-[#0F1A12] leading-none tracking-tight mt-2">
                  {formatKes(totalSpent)}
                </p>
                <p className="text-base font-semibold text-[#425446] mt-3 font-figures">
                  About {formatKes(costPerBird)} for each of {farm.currentLiveChicks} live birds
                </p>
              </div>

              <span
                className="h-12 w-12 rounded-full bg-gradient-to-br from-[#1E7541] to-[#14532D] flex items-center justify-center shrink-0 text-white shadow-xs"
                aria-hidden="true"
              >
                <ChevronRight className="w-7 h-7" />
              </span>
            </div>

            <div className="pt-3.5 border-t border-[#E6ECE7] flex items-center justify-between gap-3">
              <span className="text-base font-bold text-[#14532D]">
                View costs, colors &amp; charts
              </span>
              <ArrowRight className="w-5 h-5 text-[#14532D] shrink-0" />
            </div>
          </motion.button>
        </div>

        {/* Right Column: Live Birds Card */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 bg-gradient-to-br from-white via-[#FCFDFB] to-[#EEF5EE] border border-[#C6DBC9] rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-[0_6px_18px_-6px_rgba(15,26,18,0.09),0_2px_6px_-2px_rgba(20,83,45,0.04)] ring-1 ring-inset ring-white/80"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-base sm:text-lg font-bold text-[#425446]">Live birds</p>
              <p className="text-[44px] sm:text-5xl font-extrabold font-figures text-[#0F1A12] leading-none mt-1.5">
                {farm.currentLiveChicks}
              </p>
              <p className="text-base font-semibold text-[#425446] mt-2 font-figures">
                {farm.initialChicks} started · {totalDied} died ({lossPct}%)
              </p>
              <p className="text-base font-bold text-[#14532D] mt-1 font-figures">
                Age: {calc.completedWeeks} wks {calc.remainderDays} days · {calc.stageName}
              </p>
            </div>
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-white to-[#E6F0E7] border border-[#D0DDD2] flex items-center justify-center shrink-0">
              <ChickIcon className="w-11 h-11" />
            </div>
          </div>

          {/* Feed Today + Eggs Collected Pair */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onGoToFeed}
              className="text-left rounded-2xl bg-gradient-to-br from-[#FFFDF4] via-[#FEF6DC] to-[#FDECB8] border border-[#E5DEC9] p-4 hover:brightness-[0.98] hover:-translate-y-[1px] active:scale-[0.985] transition-all shadow-[0_2px_8px_-3px_rgba(15,26,18,0.07)] ring-1 ring-inset ring-white/60"
            >
              <p className="text-sm font-bold text-[#92400E]">Feed today</p>
              <p className="text-2xl sm:text-3xl font-extrabold font-figures text-[#0F1A12] mt-1 leading-none">
                {calc.dailyKgTotal.toFixed(1)} kg
              </p>
              <p className="text-sm font-bold font-figures text-[#92400E] mt-1.5">
                {calc.gramsPerBird} g / bird
              </p>
            </button>

            <button
              type="button"
              onClick={onGoToEggs}
              className="text-left rounded-2xl bg-gradient-to-br from-[#F7FBFF] via-[#ECF5FD] to-[#DDECF9] border border-[#C9DCEB] p-4 hover:brightness-[0.98] hover:-translate-y-[1px] active:scale-[0.985] transition-all shadow-[0_2px_8px_-3px_rgba(15,26,18,0.07)] ring-1 ring-inset ring-white/60"
            >
              <p className="text-sm font-bold text-[#075985]">Eggs collected</p>
              <p className="text-2xl sm:text-3xl font-extrabold font-figures text-[#0F1A12] mt-1 leading-none">
                {eggTotals.totalTrays}
              </p>
              <p className="text-sm font-bold text-[#075985] mt-1.5">
                {eggTotals.totalTrays === 1 ? 'tray' : 'trays'}
              </p>
            </button>
          </div>

          {/* Primary Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => onOpenAddCost('feed')}
              className="min-h-[56px] rounded-2xl bg-gradient-to-r from-[#1A6B3A] to-[#14532D] hover:from-[#14532D] hover:to-[#0C361C] active:scale-[0.985] text-white font-bold text-lg px-4 py-3 transition-all shadow-xs flex items-center justify-center gap-2"
            >
              <Plus className="w-6 h-6 shrink-0" />
              <span>Add Farm Cost</span>
            </button>
            <button
              type="button"
              onClick={onOpenRecordLoss}
              className="min-h-[56px] rounded-2xl border border-[#E4B8B8] bg-gradient-to-br from-[#FFF9F9] to-[#FDE8E8] hover:to-[#FAD4D4] active:scale-[0.985] text-[#B91C1C] font-bold text-lg px-4 py-3 transition-all flex items-center justify-center gap-2"
            >
              <MinusCircle className="w-6 h-6 shrink-0" />
              <span>Record Chick Loss</span>
            </button>
          </div>
        </motion.section>
      </div>

      {/* Simple Recent Records Preview with Arrow Link to Full Costs Tab */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        className="bg-gradient-to-br from-white via-[#FCFDFB] to-[#EEF5EE] border border-[#C6DBC9] rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_6px_18px_-6px_rgba(15,26,18,0.09),0_2px_6px_-2px_rgba(20,83,45,0.04)] ring-1 ring-inset ring-white/80"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-xl font-bold font-display text-[#0F1A12]">Recent Records</h2>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setRecentTab('costs')}
              className={`min-h-[42px] px-4 py-1.5 rounded-xl text-sm font-bold transition-colors whitespace-nowrap ${
                recentTab === 'costs'
                  ? 'bg-[#14532D] text-white'
                  : 'bg-[#E9EFE8] text-[#425446] hover:text-[#0F1A12]'
              }`}
            >
              Latest Costs
            </button>
            <button
              type="button"
              onClick={() => setRecentTab('losses')}
              className={`min-h-[42px] px-4 py-1.5 rounded-xl text-sm font-bold transition-colors whitespace-nowrap ${
                recentTab === 'losses'
                  ? 'bg-[#14532D] text-white'
                  : 'bg-[#E9EFE8] text-[#425446] hover:text-[#0F1A12]'
              }`}
            >
              Losses ({totalDied})
            </button>
            <button
              type="button"
              onClick={onGoToCosts}
              className="min-h-[42px] px-4 py-1.5 rounded-xl border border-[#C6D5C8] bg-[#F4F7F4] text-sm font-bold text-[#14532D] hover:bg-[#E9EFE8] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>All {expenses.length} Costs</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>

        {recentTab === 'losses' ? (
          sortedMortality.length === 0 ? (
            <p className="text-base font-medium text-[#425446] py-6 text-center">
              No chick losses recorded.
            </p>
          ) : (
            <div className="divide-y divide-[#E4EBE4]">
              {sortedMortality.map((log) => {
                const isConfirming = confirmingLossId === log.id;
                const isDeleting = deletingLossId === log.id;
                return (
                  <div key={log.id} className="py-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-lg font-extrabold text-[#B91C1C] font-figures">
                          {log.countDied} {log.countDied === 1 ? 'chick' : 'chicks'} died
                        </p>
                        <p className="text-sm sm:text-base font-medium text-[#425446]">
                          {formatDateShort(log.date)} · {log.reason}
                        </p>
                      </div>
                      {!isConfirming && (
                        <button
                          type="button"
                          onClick={() => setConfirmingLossId(log.id)}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#D0DDD2] bg-[#F4F7F4] text-[#425446] hover:text-[#B91C1C] hover:border-[#E4B8B8] hover:bg-[#FDF4F4] transition-colors"
                          aria-label="Delete chick loss record"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      )}
                    </div>

                    {isConfirming && (
                      <div className="rounded-xl border border-[#E4B8B8] bg-[#FDF4F4] p-3.5 space-y-2.5">
                        <p className="text-sm font-bold text-[#B91C1C]">
                          Are you sure you want to delete this entry? ({log.countDied}{' '}
                          {log.countDied === 1 ? 'chick' : 'chicks'} will be added back to live birds)
                        </p>
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmingLossId(null)}
                            className="min-h-[44px] rounded-xl border border-[#D0DDD2] bg-white text-[#0F1A12] font-bold text-sm hover:bg-[#E9EFE8]"
                          >
                            No, Keep
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDeleteMortality(log)}
                            className="min-h-[44px] rounded-xl bg-[#B91C1C] text-white font-bold text-sm hover:bg-red-800 disabled:opacity-60"
                          >
                            {isDeleting ? 'Deleting...' : 'Yes, Delete'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        ) : recentExpenses.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-base font-medium text-[#425446]">No costs recorded yet.</p>
            <button
              type="button"
              onClick={() => onOpenAddCost('feed')}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#14532D] text-white font-bold"
            >
              Add First Cost
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E4EBE4]">
            {recentExpenses.map((exp) => (
              <button
                key={exp.id}
                type="button"
                onClick={() => onInspectCost(exp)}
                className="w-full text-left py-4 px-2 -mx-2 rounded-xl hover:bg-[#F4F7F4] transition-colors flex items-center justify-between gap-3 min-h-[72px]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`h-12 w-12 rounded-xl border flex items-center justify-center shrink-0 ${
                      CATEGORY_ICON_BG[exp.category]
                    }`}
                  >
                    {renderCategoryIcon(exp.category, 'w-7 h-7')}
                  </div>
                  <div className="min-w-0">
                    <p className="text-base sm:text-lg font-bold text-[#0F1A12] truncate">
                      {exp.title}
                    </p>
                    <p className="text-sm sm:text-base font-medium text-[#425446] truncate">
                      {CATEGORY_LABELS[exp.category]} · {formatDateShort(exp.date)}
                      {exp.quantityLabel && exp.category !== 'medicine'
                        ? ` · ${exp.quantityLabel}`
                        : ''}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  {exp.needsCostReview && exp.amountKes === 0 ? (
                    <span className="text-base font-bold text-[#B45309]">Tap to add KES</span>
                  ) : (
                    <span className="text-xl sm:text-2xl font-extrabold font-figures text-[#0F1A12]">
                      {formatKes(exp.amountKes)}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </motion.section>
    </div>
  );
};
