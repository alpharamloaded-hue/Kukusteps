import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ExpenseCategory, ExpenseDoc, FarmDoc, MortalityLogDoc } from '../types';
import { CATEGORY_LABELS, formatDateShort, formatKes } from '../lib/poultryStandards';
import {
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

const CATEGORY_HEX: Record<ExpenseCategory, string> = {
  feed: '#D97706',
  vaccine: '#15803D',
  medicine: '#B91C1C',
  extra: '#0F766E',
  chicks: '#1D4ED8',
};

const CATEGORY_BAR_CLASS: Record<ExpenseCategory, string> = {
  feed: 'bg-gradient-to-r from-[#F59E0B] to-[#D97706]',
  vaccine: 'bg-gradient-to-r from-[#22C55E] to-[#15803D]',
  medicine: 'bg-gradient-to-r from-[#EF4444] to-[#B91C1C]',
  extra: 'bg-gradient-to-r from-[#14B8A6] to-[#0F766E]',
  chicks: 'bg-gradient-to-r from-[#3B82F6] to-[#1D4ED8]',
};

const CATEGORY_ICON_BG: Record<ExpenseCategory, string> = {
  chicks: 'bg-[#FEF9E7] border-[#E5DEC9]',
  feed: 'bg-[#FFFBF0] border-[#E5DEC9]',
  vaccine: 'bg-[#F2F7F3] border-[#D0DDD2]',
  medicine: 'bg-[#FDF4F4] border-[#EAD3D3]',
  extra: 'bg-[#F2F7F7] border-[#CFE0DF]',
};

const CATEGORY_DISPLAY_ORDER: ExpenseCategory[] = ['feed', 'vaccine', 'medicine', 'extra', 'chicks'];

interface CostsTabProps {
  farm: FarmDoc;
  expenses: ExpenseDoc[];
  mortalityLogs: MortalityLogDoc[];
  onOpenAddCost: (category?: ExpenseCategory) => void;
  onOpenEditCost: (expense: ExpenseDoc) => void;
  onInspectCost: (expense: ExpenseDoc) => void;
  onToast: (msg: string) => void;
}

export const CostsTab: React.FC<CostsTabProps> = ({
  farm,
  expenses,
  mortalityLogs,
  onOpenAddCost,
  onOpenEditCost,
  onInspectCost,
  onToast,
}) => {
  const [filter, setFilter] = useState<'all' | ExpenseCategory | 'losses'>('all');
  const [selectedChartCat, setSelectedChartCat] = useState<ExpenseCategory | null>(null);
  const [confirmEditChicks, setConfirmEditChicks] = useState(false);
  const [confirmingLossId, setConfirmingLossId] = useState<string | null>(null);
  const [deletingLossId, setDeletingLossId] = useState<string | null>(null);

  const chicksExpense = useMemo(
    () => expenses.find((e) => e.category === 'chicks') || null,
    [expenses]
  );

  const totals = useMemo(() => {
    const map: Record<ExpenseCategory, number> = {
      feed: 0,
      vaccine: 0,
      medicine: 0,
      extra: 0,
      chicks: 0,
    };
    const counts: Record<ExpenseCategory, number> = {
      feed: 0,
      vaccine: 0,
      medicine: 0,
      extra: 0,
      chicks: 0,
    };
    for (const exp of expenses) {
      map[exp.category] += exp.amountKes;
      counts[exp.category] += 1;
    }
    const grand = map.feed + map.vaccine + map.medicine + map.extra + map.chicks;
    const ongoing = map.feed + map.vaccine + map.medicine + map.extra;
    return { map, counts, grand, ongoing };
  }, [expenses]);

  const costPerBird =
    farm.currentLiveChicks > 0 ? totals.grand / farm.currentLiveChicks : 0;
  const ongoingPerBird =
    farm.currentLiveChicks > 0 ? totals.ongoing / farm.currentLiveChicks : 0;
  const totalDied = Math.max(0, farm.initialChicks - farm.currentLiveChicks);

  // Donut Chart SVG geometry
  const donutSegments = useMemo(() => {
    const radius = 66;
    const circumference = 2 * Math.PI * radius;
    let accumulatedPct = 0;

    return CATEGORY_DISPLAY_ORDER.map((cat) => {
      const val = totals.map[cat];
      const pct = totals.grand > 0 ? (val / totals.grand) * 100 : 0;
      const dashLength = (pct / 100) * circumference;
      const dashOffset = -((accumulatedPct / 100) * circumference);
      accumulatedPct += pct;
      return {
        cat,
        val,
        pct,
        roundedPct: Math.round(pct),
        dashLength,
        dashOffset,
        circumference,
        radius,
      };
    });
  }, [totals]);

  // Monthly Spending Summary
  const monthlySpend = useMemo(() => {
    const bucket = new Map<string, { key: string; label: string; total: number; count: number }>();
    for (const exp of expenses) {
      const ym = /^\d{4}-\d{2}/.test(exp.date) ? exp.date.slice(0, 7) : 'other';
      let label = 'Other';
      if (ym !== 'other') {
        const [y, m] = ym.split('-').map(Number);
        label = new Date(y, (m || 1) - 1, 1).toLocaleDateString('en-KE', {
          month: 'short',
          year: 'numeric',
        });
      }
      const existing = bucket.get(ym) || { key: ym, label, total: 0, count: 0 };
      existing.total += exp.amountKes;
      existing.count += 1;
      bucket.set(ym, existing);
    }
    const items = Array.from(bucket.values()).sort((a, b) => a.key.localeCompare(b.key));
    const maxVal = items.reduce((m, i) => Math.max(m, i.total), 0);
    return { items, maxVal };
  }, [expenses]);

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
    setDeletingLossId(log.id);
    try {
      await deleteMortalityLog(farm, log);
      setConfirmingLossId(null);
      onToast(`Restored ${log.countDied} bird(s) to live count`);
    } finally {
      setDeletingLossId(null);
    }
  };

  const activeDonutInfo = selectedChartCat
    ? {
        label: CATEGORY_LABELS[selectedChartCat],
        amount: totals.map[selectedChartCat],
        pct:
          totals.grand > 0
            ? Math.round((totals.map[selectedChartCat] / totals.grand) * 100)
            : 0,
      }
    : {
        label: 'Total spent',
        amount: totals.grand,
        pct: 100,
      };

  return (
    <div className="space-y-5">
      {/* Page Title & Quick Add CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-[#0A140C]">
            Farm Costs &amp; Charts
          </h1>
          <p className="text-sm sm:text-base font-medium text-[#2F4133]">
            Full cost breakdown by color, percentages, monthly trend, and records
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenAddCost('feed')}
          className="min-h-[50px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#1A6B3A] to-[#14532D] hover:from-[#14532D] hover:to-[#0C361C] active:scale-[0.98] text-white font-bold text-base transition-all inline-flex items-center justify-center gap-2 shrink-0 shadow-xs whitespace-nowrap"
        >
          <Plus className="w-5 h-5 shrink-0" />
          <span>Add Farm Cost</span>
        </button>
      </div>

      {/* Main 2-Column Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Color Bar + Category Breakdown with Percentages */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 bg-gradient-to-br from-white via-[#FCFDFB] to-[#EEF5EE] border border-[#C6DBC9] rounded-3xl p-5 sm:p-6 space-y-5 shadow-[0_6px_18px_-6px_rgba(15,26,18,0.09),0_2px_6px_-2px_rgba(20,83,45,0.04)] ring-1 ring-inset ring-white/80"
        >
          <div>
            <p className="text-base font-bold text-[#425446]">Total money spent</p>
            <p className="text-[42px] sm:text-5xl font-extrabold font-figures text-[#0F1A12] leading-none tracking-tight mt-1.5">
              {formatKes(totals.grand)}
            </p>
            <p className="text-base font-semibold text-[#425446] mt-2 font-figures">
              About {formatKes(costPerBird)} per live bird · {expenses.length}{' '}
              {expenses.length === 1 ? 'record' : 'records'}
            </p>
          </div>

          {/* Color-Coded Stacked Proportion Bar */}
          <div className="space-y-1.5">
            <div
              className="h-4 w-full rounded-full bg-[#E9EFE8] border border-[#D0DDD2] overflow-hidden flex gap-0.5"
              aria-hidden="true"
            >
              {totals.grand > 0 ? (
                CATEGORY_DISPLAY_ORDER.map((cat) => {
                  const pct = (totals.map[cat] / totals.grand) * 100;
                  if (pct <= 0) return null;
                  return (
                    <div
                      key={cat}
                      className={`h-full ${CATEGORY_BAR_CLASS[cat]}`}
                      style={{ width: `${pct}%` }}
                    />
                  );
                })
              ) : (
                <div className="h-full w-full bg-[#DCE4DD]" />
              )}
            </div>
            <p className="text-xs font-semibold text-[#425446]">
              Color share of total farm spending
            </p>
          </div>

          {/* Detailed Category Breakdown Rows (Chicks at the bottom & non-addable) */}
          <div className="divide-y divide-[#E4EBE4]">
            {CATEGORY_DISPLAY_ORDER.map((cat) => {
              const amount = totals.map[cat];
              const pct = totals.grand > 0 ? Math.round((amount / totals.grand) * 100) : 0;
              const isChicks = cat === 'chicks';

              const handleCategoryClick = () => {
                if (isChicks) {
                  if (chicksExpense) {
                    setConfirmEditChicks(true);
                  } else {
                    onOpenAddCost('chicks');
                  }
                } else {
                  onOpenAddCost(cat);
                }
              };

              return (
                <div key={cat} className="py-3.5 first:pt-1 last:pb-0 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                    <div className="flex items-center justify-between gap-2 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={handleCategoryClick}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left py-1 rounded-xl hover:bg-[#EEF2EE] transition-colors"
                      >
                        <span
                          className={`h-3.5 w-3.5 rounded-full shrink-0 ${CATEGORY_BAR_CLASS[cat]}`}
                          aria-hidden="true"
                        />
                        {renderCategoryIcon(cat, 'w-7 h-7 shrink-0')}
                        <div className="min-w-0">
                          <p className="text-base sm:text-lg font-bold text-[#0A140C] whitespace-nowrap">
                            {CATEGORY_LABELS[cat]}
                          </p>
                          <p className="text-xs sm:text-sm font-medium text-[#2F4133] font-figures">
                            {totals.counts[cat]} {totals.counts[cat] === 1 ? 'item' : 'items'}
                          </p>
                        </div>
                      </button>

                      {/* Mobile Add/Edit button stays aligned with category name */}
                      <div className="sm:hidden shrink-0">
                        {isChicks ? (
                          <button
                            type="button"
                            onClick={handleCategoryClick}
                            className="min-h-[40px] px-3 rounded-xl border-2 border-[#8FA392] bg-[#EEF2EE] text-[#0A140C] text-sm font-bold hover:bg-[#E3EAE4] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <Pencil className="w-4 h-4 shrink-0" />
                            <span>{chicksExpense ? 'Edit' : 'Set'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenAddCost(cat)}
                            className="min-h-[40px] px-3 rounded-xl bg-[#14532D] text-white text-sm font-bold hover:bg-[#0E3D20] transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <Plus className="w-4 h-4 shrink-0" />
                            <span>Add</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pl-6 sm:pl-0">
                      <div className="flex items-baseline justify-between sm:justify-end gap-2 w-full sm:w-auto sm:text-right">
                        <span className="text-xl sm:text-2xl font-extrabold font-figures text-[#0A140C]">
                          {formatKes(amount)}
                        </span>
                        <span className="text-base font-extrabold font-figures text-[#2F4133] inline-block min-w-[3ch] text-right">
                          {pct}%
                        </span>
                      </div>

                      <div className="hidden sm:block shrink-0">
                        {isChicks ? (
                          <button
                            type="button"
                            onClick={handleCategoryClick}
                            className="min-h-[42px] px-3 rounded-xl border-2 border-[#8FA392] bg-[#EEF2EE] text-[#0A140C] text-sm font-bold hover:bg-[#E3EAE4] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <Pencil className="w-4 h-4 shrink-0" />
                            <span>{chicksExpense ? 'Edit' : 'Set'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenAddCost(cat)}
                            className="min-h-[42px] px-3 rounded-xl bg-[#14532D] text-white text-sm font-bold hover:bg-[#0E3D20] transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <Plus className="w-4 h-4 shrink-0" />
                            <span>Add</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Individual Category Progress Bar */}
                  <div className="h-2 w-full rounded-full bg-[#E5EDE5] overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      className={`h-full rounded-full origin-left ${CATEGORY_BAR_CLASS[cat]}`}
                      style={{ width: `${Math.max(pct > 0 ? 2 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {confirmEditChicks && chicksExpense && (
            <div className="rounded-2xl border-2 border-[#D97706] bg-[#FEF3C7] p-4 space-y-3">
              <p className="text-sm sm:text-base font-extrabold text-[#0A140C]">
                Are you sure you want to edit this field? Chicks are already bought (
                {chicksExpense.title} · {formatKes(chicksExpense.amountKes)}).
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmEditChicks(false)}
                  className="min-h-[46px] rounded-xl border-2 border-[#B7C4B8] bg-white text-[#0A140C] font-bold text-sm hover:bg-[#E3EAE4]"
                >
                  No, Keep
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmEditChicks(false);
                    onOpenEditCost(chicksExpense);
                  }}
                  className="min-h-[46px] rounded-xl bg-[#B45309] text-white font-bold text-sm hover:bg-[#92400E]"
                >
                  Yes, Edit
                </button>
              </div>
            </div>
          )}
        </motion.section>

        {/* Right: Cost Share Donut Chart + Ongoing vs Flock Split */}
        <div className="lg:col-span-5 space-y-5">
          {/* Interactive Ring / Donut Chart */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="bg-gradient-to-br from-white via-[#FCFDFB] to-[#EEF5EE] border border-[#C6DBC9] rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_6px_18px_-6px_rgba(15,26,18,0.09),0_2px_6px_-2px_rgba(20,83,45,0.04)] ring-1 ring-inset ring-white/80"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold font-display text-[#0F1A12]">
                Spending Share Chart
              </h2>
              {selectedChartCat && (
                <button
                  type="button"
                  onClick={() => setSelectedChartCat(null)}
                  className="min-h-[36px] px-3 rounded-lg bg-[#E9EFE8] text-xs font-bold text-[#14532D] hover:bg-[#DCE5DB]"
                >
                  Show All
                </button>
              )}
            </div>

            <div className="flex flex-col items-center py-2">
              <div className="relative w-48 h-48 flex items-center justify-center">
                <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90" aria-hidden="true">
                  <circle
                    cx="80"
                    cy="80"
                    r="66"
                    fill="none"
                    stroke="#E3EAE4"
                    strokeWidth="22"
                  />
                  {totals.grand > 0 &&
                    donutSegments.map((seg) => {
                      if (seg.val <= 0) return null;
                      const dimmed = selectedChartCat !== null && selectedChartCat !== seg.cat;
                      return (
                        <circle
                          key={seg.cat}
                          cx="80"
                          cy="80"
                          r={seg.radius}
                          fill="none"
                          stroke={CATEGORY_HEX[seg.cat]}
                          strokeWidth={selectedChartCat === seg.cat ? '26' : '22'}
                          strokeDasharray={`${seg.dashLength} ${seg.circumference}`}
                          strokeDashoffset={seg.dashOffset}
                          opacity={dimmed ? 0.28 : 1}
                          className="cursor-pointer transition-opacity"
                          onClick={() =>
                            setSelectedChartCat((prev) => (prev === seg.cat ? null : seg.cat))
                          }
                        />
                      );
                    })}
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
                  <span className="text-xs font-bold text-[#2F4133]">{activeDonutInfo.label}</span>
                  <span className="text-xl font-extrabold font-figures text-[#0A140C] leading-tight mt-0.5">
                    {formatKes(activeDonutInfo.amount)}
                  </span>
                  <span className="text-sm font-extrabold font-figures text-[#14532D] mt-0.5">
                    {activeDonutInfo.pct}%
                  </span>
                </div>
              </div>
            </div>

            {/* Interactive Chart Legend */}
            <div className="flex flex-wrap gap-2">
              {CATEGORY_DISPLAY_ORDER.map((cat) => {
                const pct =
                  totals.grand > 0 ? Math.round((totals.map[cat] / totals.grand) * 100) : 0;
                const active = selectedChartCat === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedChartCat((prev) => (prev === cat ? null : cat))}
                    className={`min-h-[44px] flex-1 min-w-[138px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-[#E3EAE4] border-[#14532D]'
                        : 'bg-[#F4F7F4] border-[#D0DDD2] hover:bg-[#E9EFE8]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`h-3 w-3 rounded-full shrink-0 ${CATEGORY_BAR_CLASS[cat]}`}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-bold text-[#0F1A12] whitespace-nowrap">
                        {CATEGORY_LABELS[cat]}
                      </span>
                    </span>
                    <span className="text-sm font-extrabold font-figures text-[#0F1A12] shrink-0">
                      {pct}%
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.section>

          {/* Flock Purchase vs Ongoing Care */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: 0.09, ease: [0.16, 1, 0.3, 1] }}
            className="bg-gradient-to-br from-white via-[#FCFDFB] to-[#EEF5EE] border border-[#C6DBC9] rounded-3xl p-5 sm:p-6 space-y-3 shadow-[0_6px_18px_-6px_rgba(15,26,18,0.09),0_2px_6px_-2px_rgba(20,83,45,0.04)] ring-1 ring-inset ring-white/80"
          >
            <h2 className="text-lg font-bold font-display text-[#0F1A12]">
              Flock Cost vs Care Cost
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-gradient-to-br from-[#F7FBF8] via-[#EDF6EF] to-[#DDF0E2] border border-[#C6DBC9] p-4 shadow-[0_2px_8px_-3px_rgba(15,26,18,0.07)] ring-1 ring-inset ring-white/60">
                <p className="text-sm font-bold text-[#14532D]">Ongoing care</p>
                <p className="text-2xl font-extrabold font-figures text-[#0F1A12] mt-1">
                  {formatKes(totals.ongoing)}
                </p>
                <p className="text-xs sm:text-sm font-bold text-[#14532D] mt-1 font-figures">
                  {formatKes(ongoingPerBird)} / bird
                </p>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-[#F7FBFF] via-[#ECF5FD] to-[#DDECF9] border border-[#C9DCEB] p-4 shadow-[0_2px_8px_-3px_rgba(15,26,18,0.07)] ring-1 ring-inset ring-white/60">
                <p className="text-sm font-bold text-[#075985]">Chicks bought</p>
                <p className="text-2xl font-extrabold font-figures text-[#0F1A12] mt-1">
                  {formatKes(totals.map.chicks)}
                </p>
                <p className="text-xs sm:text-sm font-bold text-[#075985] mt-1 font-figures">
                  {totals.grand > 0
                    ? `${Math.round((totals.map.chicks / totals.grand) * 100)}% of total`
                    : '0% of total'}
                </p>
              </div>
            </div>
          </motion.section>
        </div>
      </div>

      {/* Monthly Spending Chart */}
      {monthlySpend.items.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="bg-gradient-to-br from-white via-[#FCFDFB] to-[#EEF5EE] border border-[#C6DBC9] rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_6px_18px_-6px_rgba(15,26,18,0.09),0_2px_6px_-2px_rgba(20,83,45,0.04)] ring-1 ring-inset ring-white/80"
        >
          <h2 className="text-xl font-bold font-display text-[#0F1A12]">
            Monthly Spending Summary
          </h2>
          <div className="space-y-3">
            {monthlySpend.items.map((month, idx) => {
              const widthPct =
                monthlySpend.maxVal > 0
                  ? Math.max(6, Math.round((month.total / monthlySpend.maxVal) * 100))
                  : 0;
              const barColor =
                idx % 2 === 0
                  ? 'bg-gradient-to-r from-[#22C55E] to-[#15803D]'
                  : 'bg-gradient-to-r from-[#F59E0B] to-[#D97706]';
              return (
                <div key={month.key} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-base font-bold text-[#0F1A12]">
                      {month.label}
                      <span className="ml-2 text-sm font-medium text-[#425446] font-figures">
                        ({month.count} {month.count === 1 ? 'item' : 'items'})
                      </span>
                    </span>
                    <span className="text-xl sm:text-2xl font-extrabold font-figures text-[#14532D]">
                      {formatKes(month.total)}
                    </span>
                  </div>
                  <div className="h-4 w-full rounded-full bg-[#E5EDE5] border border-[#D0DDD2] overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.5, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                      className={`h-full rounded-full origin-left ${barColor}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>
      )}

      {/* Full Cost & Loss Records List */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
        className="bg-gradient-to-br from-white via-[#FCFDFB] to-[#EEF5EE] border border-[#C6DBC9] rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_6px_18px_-6px_rgba(15,26,18,0.09),0_2px_6px_-2px_rgba(20,83,45,0.04)] ring-1 ring-inset ring-white/80"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-xl font-bold font-display text-[#0F1A12]">
            All Cost &amp; Loss Records
          </h2>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'feed', label: 'Feeds' },
                { id: 'vaccine', label: 'Vaccines' },
                { id: 'medicine', label: 'Medicines' },
                { id: 'extra', label: 'Extras' },
                { id: 'chicks', label: 'Chicks' },
                { id: 'losses', label: `Losses (${totalDied})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[42px] px-3.5 py-1.5 rounded-xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab.id
                    ? 'bg-[#14532D] text-white'
                    : 'bg-[#E3EAE4] text-[#2F4133] hover:text-[#0A140C]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filter === 'losses' ? (
          sortedMortality.length === 0 ? (
            <p className="text-base font-medium text-[#2F4133] py-6 text-center">
              No chick losses recorded.
            </p>
          ) : (
            <div className="divide-y divide-[#C9D3CA]">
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
                        <p className="text-sm sm:text-base font-medium text-[#2F4133]">
                          {formatDateShort(log.date)} · {log.reason}
                        </p>
                      </div>
                      {!isConfirming && (
                        <button
                          type="button"
                          onClick={() => setConfirmingLossId(log.id)}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border-2 border-[#B7C4B8] bg-[#EEF2EE] text-[#2F4133] hover:text-[#B91C1C] hover:border-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
                          aria-label="Delete chick loss record"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      )}
                    </div>

                    {isConfirming && (
                      <div className="rounded-xl border-2 border-[#DC2626] bg-[#FEF2F2] p-3.5 space-y-2.5">
                        <p className="text-sm font-bold text-[#B91C1C]">
                          Are you sure you want to delete this entry? ({log.countDied}{' '}
                          {log.countDied === 1 ? 'chick' : 'chicks'} will be added back to live birds)
                        </p>
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmingLossId(null)}
                            className="min-h-[44px] rounded-xl border-2 border-[#B7C4B8] bg-white text-[#0A140C] font-bold text-sm hover:bg-[#E3EAE4]"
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
        ) : visibleExpenses.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-base font-medium text-[#2F4133]">
              No costs recorded in this category yet.
            </p>
            {filter !== 'chicks' && (
              <button
                type="button"
                onClick={() => onOpenAddCost(filter === 'all' ? 'feed' : filter)}
                className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#14532D] text-white font-bold"
              >
                Add First Cost
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#C9D3CA]">
            {visibleExpenses.map((exp) => (
              <button
                key={exp.id}
                type="button"
                onClick={() => onInspectCost(exp)}
                className="w-full text-left py-4 px-2 -mx-2 rounded-xl hover:bg-[#EEF2EE] transition-colors flex items-center justify-between gap-3 min-h-[72px]"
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
                    <p className="text-base sm:text-lg font-bold text-[#0A140C] leading-snug">
                      {exp.title}
                    </p>
                    <p className="text-sm sm:text-base font-medium text-[#2F4133] leading-snug">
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
                    <span className="text-xl sm:text-2xl font-extrabold font-figures text-[#0A140C]">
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
