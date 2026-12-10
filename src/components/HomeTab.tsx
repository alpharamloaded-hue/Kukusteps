import React, { useMemo, useState } from 'react';
import { AlertTriangle, ChevronRight, MinusCircle, Plus, Trash2 } from 'lucide-react';
import { ExpenseCategory, ExpenseDoc, FarmDoc, MortalityLogDoc } from '../types';
import {
  CATEGORY_LABELS,
  formatDateShort,
  formatKes,
  getFlockAgeAndStage,
} from '../lib/poultryStandards';
import {
  ChickIcon,
  ExtraCategoryIcon,
  FeedSackIcon,
  MedicineCategoryIcon,
  VaccineCategoryIcon,
} from './ChickenIcons';
import { deleteMortalityLog } from '../lib/farmService';

const renderCategoryIcon = (cat: ExpenseCategory, sizeClass = 'w-6 h-6') => {
  switch (cat) {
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

interface HomeTabProps {
  farm: FarmDoc;
  expenses: ExpenseDoc[];
  mortalityLogs: MortalityLogDoc[];
  onOpenAddCost: (category?: ExpenseCategory) => void;
  onOpenEditCost: (expense: ExpenseDoc) => void;
  onOpenRecordLoss: () => void;
  onGoToFeed: () => void;
  onToast: (msg: string) => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  farm,
  expenses,
  mortalityLogs,
  onOpenAddCost,
  onOpenEditCost,
  onOpenRecordLoss,
  onGoToFeed,
  onToast,
}) => {
  const [filter, setFilter] = useState<'all' | ExpenseCategory | 'losses'>('all');

  const calc = useMemo(
    () => getFlockAgeAndStage(farm.arrivalDate, farm.currentLiveChicks),
    [farm.arrivalDate, farm.currentLiveChicks]
  );

  const totals = useMemo(() => {
    const map: Record<ExpenseCategory, number> = {
      feed: 0,
      vaccine: 0,
      medicine: 0,
      extra: 0,
    };
    for (const exp of expenses) {
      map[exp.category] += exp.amountKes;
    }
    const grand = map.feed + map.vaccine + map.medicine + map.extra;
    return { ...map, grand };
  }, [expenses]);

  const pendingCostItems = useMemo(
    () => expenses.filter((e) => e.needsCostReview || (e.category === 'feed' && e.amountKes === 0)),
    [expenses]
  );

  const totalDied = Math.max(0, farm.initialChicks - farm.currentLiveChicks);
  const costPerBird =
    farm.currentLiveChicks > 0 ? totals.grand / farm.currentLiveChicks : 0;

  const sortedExpenses = useMemo(
    () => [...expenses].sort((a, b) => b.date.localeCompare(a.date)),
    [expenses]
  );

  const sortedMortality = useMemo(
    () => [...mortalityLogs].sort((a, b) => b.date.localeCompare(a.date)),
    [mortalityLogs]
  );

  const visibleExpenses = useMemo(() => {
    if (filter === 'losses') return [];
    if (filter === 'all') return sortedExpenses;
    return sortedExpenses.filter((e) => e.category === filter);
  }, [filter, sortedExpenses]);

  const handleDeleteMortality = async (log: MortalityLogDoc) => {
    await deleteMortalityLog(farm, log);
    onToast(`Restored ${log.countDied} bird(s) to live count`);
  };

  return (
    <div className="space-y-6">
      {/* Pending Dec 8 Feed Price Alert */}
      {pendingCostItems.length > 0 && (
        <button
          type="button"
          onClick={() => onOpenEditCost(pendingCostItems[0])}
          className="w-full text-left rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-center justify-between gap-3 hover:bg-amber-100/80 transition-colors"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
            <div>
              <p className="text-base font-bold text-[#1C231D]">
                Add price for {pendingCostItems[0].title}
              </p>
              <p className="text-sm text-[#5A635B]">
                {formatDateShort(pendingCostItems[0].date)} · Tap here to enter exact KES paid
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#D97706] shrink-0" />
        </button>
      )}

      {/* Top Desktop 2-column / Mobile Stacked Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Flock Hero Card */}
        <section className="lg:col-span-7 bg-white border border-[#E5E0D5] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#5A635B]">Live Chickens</p>
              <div className="flex items-baseline gap-2.5 mt-1">
                <span className="text-4xl sm:text-5xl font-extrabold font-figures text-[#1C231D]">
                  {farm.currentLiveChicks}
                </span>
                <span className="text-base text-[#5A635B] font-figures">
                  / {farm.initialChicks} started
                </span>
              </div>
              <p className="text-sm text-[#5A635B] mt-2">
                Arrived {formatDateShort(farm.arrivalDate)} · {totalDied} died
              </p>
            </div>

            <div className="h-16 w-16 rounded-2xl bg-[#F2EFE6] flex items-center justify-center shrink-0">
              <ChickIcon className="w-11 h-11" />
            </div>
          </div>

          {/* Stage & Daily Feed Quick Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#E5E0D5]">
            <div>
              <p className="text-xs font-semibold text-[#5A635B]">Current Age &amp; Stage</p>
              <p className="text-base font-bold text-[#1C231D] mt-0.5">
                {calc.completedWeeks} Weeks, {calc.remainderDays} Days
              </p>
              <p className="text-sm text-[#1F5E3B] font-semibold">{calc.stageName}</p>
            </div>

            <button
              type="button"
              onClick={onGoToFeed}
              className="text-left rounded-xl bg-[#FAF8F3] border border-[#E5E0D5] px-4 py-3 hover:bg-[#F2EFE6] transition-colors flex items-center justify-between gap-2"
            >
              <div>
                <p className="text-xs font-semibold text-[#5A635B]">Feed Today</p>
                <p className="text-xl font-bold font-figures text-[#1C231D]">
                  {calc.dailyKgTotal.toFixed(1)} kg/day
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-[#5A635B] shrink-0" />
            </button>
          </div>

          {/* Primary Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onOpenAddCost('feed')}
              className="min-h-[54px] rounded-xl bg-[#1F5E3B] text-white font-semibold text-base px-4 py-3 hover:bg-[#17492D] transition-colors flex items-center justify-center gap-2"
            >
              <Plus className="w-5 h-5 shrink-0" />
              <span>Add Farm Cost</span>
            </button>
            <button
              type="button"
              onClick={onOpenRecordLoss}
              className="min-h-[54px] rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] text-[#B91C1C] font-semibold text-base px-4 py-3 hover:bg-red-50 transition-colors flex items-center justify-center gap-2"
            >
              <MinusCircle className="w-5 h-5 shrink-0" />
              <span>Record Chick Loss</span>
            </button>
          </div>
        </section>

        {/* Total Spent Summary Card */}
        <section className="lg:col-span-5 bg-white border border-[#E5E0D5] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#5A635B]">Total Money Spent</p>
            <p className="text-3xl sm:text-4xl font-extrabold font-figures text-[#1C231D] mt-1">
              {formatKes(totals.grand)}
            </p>
            <p className="text-sm text-[#5A635B] mt-1 font-figures">
              About {formatKes(costPerBird)} per live bird
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            {(['feed', 'vaccine', 'medicine', 'extra'] as ExpenseCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onOpenAddCost(cat)}
                className="text-left rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] p-3.5 hover:bg-[#F2EFE6] transition-colors min-h-[82px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {renderCategoryIcon(cat, 'w-6 h-6 shrink-0')}
                    <span className="text-sm font-semibold text-[#5A635B] truncate">
                      {CATEGORY_LABELS[cat]}
                    </span>
                  </div>
                  <Plus className="w-4 h-4 text-[#1F5E3B] shrink-0" />
                </div>
                <p className="text-lg font-bold font-figures text-[#1C231D] mt-1.5">
                  {formatKes(totals[cat])}
                </p>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Records History */}
      <section className="bg-white border border-[#E5E0D5] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold font-display text-[#1C231D]">
            Farm Cost &amp; Loss Records
          </h2>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'feed', label: 'Feeds' },
                { id: 'vaccine', label: 'Vaccines' },
                { id: 'medicine', label: 'Medicines' },
                { id: 'extra', label: 'Extras' },
                { id: 'losses', label: `Losses (${totalDied})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab.id
                    ? 'bg-[#1F5E3B] text-white'
                    : 'bg-[#F2EFE6] text-[#5A635B] hover:text-[#1C231D]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filter === 'losses' ? (
          sortedMortality.length === 0 ? (
            <p className="text-base text-[#5A635B] py-6 text-center">No chick losses recorded.</p>
          ) : (
            <div className="divide-y divide-[#E5E0D5]">
              {sortedMortality.map((log) => (
                <div
                  key={log.id}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-base font-bold text-[#B91C1C]">
                      {log.countDied} {log.countDied === 1 ? 'chick' : 'chicks'} died
                    </p>
                    <p className="text-sm text-[#5A635B]">
                      {formatDateShort(log.date)} · {log.reason}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteMortality(log)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A635B] hover:text-[#B91C1C] hover:bg-red-50 transition-colors"
                    aria-label="Undo mortality log"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          )
        ) : visibleExpenses.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-base text-[#5A635B]">No costs recorded in this category yet.</p>
            <button
              type="button"
              onClick={() => onOpenAddCost(filter === 'all' ? 'feed' : filter)}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#1F5E3B] text-white font-semibold"
            >
              Add First Cost
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E5E0D5]">
            {visibleExpenses.map((exp) => (
              <button
                key={exp.id}
                type="button"
                onClick={() => onOpenEditCost(exp)}
                className="w-full text-left py-3.5 px-2 -mx-2 rounded-xl hover:bg-[#FAF8F3] transition-colors flex items-center justify-between gap-3 min-h-[64px]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-[#F2EFE6] flex items-center justify-center shrink-0">
                    {renderCategoryIcon(exp.category, 'w-6 h-6')}
                  </div>
                  <div className="min-w-0">
                    <p className="text-base font-semibold text-[#1C231D] truncate">{exp.title}</p>
                    <p className="text-sm text-[#5A635B] truncate">
                      {CATEGORY_LABELS[exp.category]} · {formatDateShort(exp.date)}
                      {exp.quantityLabel ? ` · ${exp.quantityLabel}` : ''}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  {exp.needsCostReview && exp.amountKes === 0 ? (
                    <span className="text-sm font-bold text-[#D97706]">Tap to add KES</span>
                  ) : (
                    <span className="text-base font-bold font-figures text-[#1C231D]">
                      {formatKes(exp.amountKes)}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
