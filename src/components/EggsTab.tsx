import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Plus, TrendingUp } from 'lucide-react';
import { EggLogDoc, ExpenseDoc, FarmDoc } from '../types';
import {
  formatDateShort,
  formatKes,
  getFlockAgeAndStage,
} from '../lib/poultryStandards';
import { EggTrayIcon } from './ChickenIcons';

interface EggsTabProps {
  farm: FarmDoc;
  expenses: ExpenseDoc[];
  eggLogs: EggLogDoc[];
  onOpenAddEgg: () => void;
  onOpenEditEgg: (log: EggLogDoc) => void;
}

export const EggsTab: React.FC<EggsTabProps> = ({
  farm,
  expenses,
  eggLogs,
  onOpenAddEgg,
  onOpenEditEgg,
}) => {
  const calc = useMemo(
    () => getFlockAgeAndStage(farm.arrivalDate, farm.currentLiveChicks),
    [farm.arrivalDate, farm.currentLiveChicks]
  );

  const totalCostKes = useMemo(
    () => expenses.reduce((sum, item) => sum + item.amountKes, 0),
    [expenses]
  );

  const eggTotals = useMemo(() => {
    const trays = eggLogs.reduce((sum, item) => sum + item.traysCount, 0);
    const loose = eggLogs.reduce((sum, item) => sum + item.looseEggs, 0);
    const extraTrays = Math.floor(loose / 30);
    const remainderLoose = loose % 30;
    const totalTraysNormalized = trays + extraTrays;
    const income = eggLogs.reduce((sum, item) => sum + item.totalIncomeKes, 0);
    return {
      totalTrays: totalTraysNormalized,
      remainderLoose,
      income,
      totalEggs: trays * 30 + loose,
    };
  }, [eggLogs]);

  const sortedEggs = useMemo(
    () => [...eggLogs].sort((a, b) => b.date.localeCompare(a.date)),
    [eggLogs]
  );

  const remainingToBreakEven = Math.max(0, totalCostKes - eggTotals.income);
  const netProfit = Math.max(0, eggTotals.income - totalCostKes);
  const brokeEven = totalCostKes > 0 && eggTotals.income >= totalCostKes;
  const progressPct =
    totalCostKes > 0 ? Math.min(100, Math.round((eggTotals.income / totalCostKes) * 100)) : 0;

  const trayPrice = farm.trayPriceKes || 380;
  const estimatedTraysNeeded =
    trayPrice > 0 ? Math.ceil(remainingToBreakEven / trayPrice) : 0;

  const expectedLayingDate = useMemo(() => {
    const [y, m, d] = farm.arrivalDate.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    dt.setDate(dt.getDate() + 18 * 7);
    return dt.toLocaleDateString('en-KE', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }, [farm.arrivalDate]);

  return (
    <div className="space-y-6">
      {/* Break-Even Hero */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="bg-gradient-to-br from-white via-[#FCFDFB] to-[#EEF5EE] border border-[#C6DBC9] rounded-3xl p-5 sm:p-6 space-y-5 shadow-[0_6px_18px_-6px_rgba(15,26,18,0.09),0_2px_6px_-2px_rgba(20,83,45,0.04)] ring-1 ring-inset ring-white/80"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-[#92400E]">
              Egg Laying &amp; Break-Even Tracker
            </p>
            {brokeEven ? (
              <p className="text-3xl sm:text-4xl font-extrabold font-figures text-[#14532D] mt-1">
                Profit: {formatKes(netProfit)}
              </p>
            ) : (
              <p className="text-3xl sm:text-4xl font-extrabold font-figures text-[#0F1A12] mt-1">
                {formatKes(remainingToBreakEven)} to break even
              </p>
            )}
            <p className="text-sm font-medium text-[#425446] mt-1.5">
              {calc.currentWeekNumber < 18
                ? `Birds are Week ${calc.currentWeekNumber} — first eggs usually start around Week 18 (${expectedLayingDate})`
                : `Flock is in ${calc.stageName} · 1 tray = 30 eggs`}
            </p>
          </div>
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#FFFDF4] to-[#FDEEC4] border border-[#E5C98B] flex items-center justify-center shrink-0 shadow-2xs">
            <EggTrayIcon className="w-11 h-11" />
          </div>
        </div>

        {/* Break-Even Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-base font-bold">
            <span className="text-[#425446]">Break-Even Progress</span>
            <span className="text-xl font-extrabold font-figures text-[#14532D]">{progressPct}%</span>
          </div>
          <div className="h-4 w-full rounded-full bg-[#E5EDE5] border border-[#D0DDD2] overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="h-full origin-left bg-gradient-to-r from-[#22C55E] to-[#15803D]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm sm:text-base font-bold text-[#425446]">
            <span className="font-figures">Money in (Eggs): {formatKes(eggTotals.income)}</span>
            <span className="font-figures">Money out (Costs): {formatKes(totalCostKes)}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#DCE6DD]">
          <div className="rounded-2xl bg-gradient-to-br from-[#F7FBF8] via-[#EDF6EF] to-[#DDF0E2] border border-[#C6DBC9] p-4 shadow-[0_2px_8px_-3px_rgba(15,26,18,0.07)] ring-1 ring-inset ring-white/60">
            <p className="text-sm font-bold text-[#14532D]">Money in (Eggs)</p>
            <p className="text-2xl sm:text-3xl font-extrabold font-figures text-[#14532D] mt-1">
              {formatKes(eggTotals.income)}
            </p>
          </div>
          <div
            className={`rounded-2xl border p-4 shadow-[0_2px_8px_-3px_rgba(15,26,18,0.07)] ring-1 ring-inset ring-white/60 ${
              brokeEven
                ? 'bg-gradient-to-br from-[#F7FBF8] via-[#EDF6EF] to-[#DDF0E2] border-[#C6DBC9]'
                : 'bg-gradient-to-br from-[#FFF9F9] via-[#FEF1F1] to-[#FCE2E2] border-[#ECCACA]'
            }`}
          >
            <p className={`text-sm font-bold ${brokeEven ? 'text-[#14532D]' : 'text-[#9F1239]'}`}>
              {brokeEven ? 'Net profit' : 'Money out to recover'}
            </p>
            <p
              className={`text-2xl sm:text-3xl font-extrabold font-figures mt-1 ${
                brokeEven ? 'text-[#14532D]' : 'text-[#B91C1C]'
              }`}
            >
              {formatKes(brokeEven ? netProfit : remainingToBreakEven)}
            </p>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-[#FFFDF4] via-[#FEF6DC] to-[#FDECB8] border border-[#E5DEC9] p-4 shadow-[0_2px_8px_-3px_rgba(15,26,18,0.07)] ring-1 ring-inset ring-white/60">
            <p className="text-sm font-bold text-[#92400E]">Trays collected</p>
            <p className="text-2xl sm:text-3xl font-extrabold font-figures text-[#0F1A12] mt-1">
              {eggTotals.totalTrays}
              {eggTotals.remainderLoose > 0 ? (
                <span className="text-base font-bold text-[#92400E]">
                  {' '}
                  +{eggTotals.remainderLoose} eggs
                </span>
              ) : null}
            </p>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-[#F7FBFF] via-[#ECF5FD] to-[#DDECF9] border border-[#C9DCEB] p-4 shadow-[0_2px_8px_-3px_rgba(15,26,18,0.07)] ring-1 ring-inset ring-white/60">
            <p className="text-sm font-bold text-[#075985]">
              Trays left (@ {formatKes(trayPrice)})
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold font-figures text-[#0F1A12] mt-1">
              {brokeEven ? '0 trays' : `${estimatedTraysNeeded} trays`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAddEgg}
          className="w-full min-h-[56px] rounded-2xl bg-gradient-to-r from-[#1A6B3A] to-[#14532D] hover:from-[#14532D] hover:to-[#0C361C] active:scale-[0.985] text-white font-bold text-lg px-4 py-3 transition-all shadow-xs flex items-center justify-center gap-2"
        >
          <Plus className="w-6 h-6 shrink-0" />
          <span>Record Eggs Collected (Daily or Weekly)</span>
        </button>
      </motion.section>

      {/* Egg Logs List */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
        className="bg-gradient-to-br from-white via-[#FCFDFB] to-[#EEF5EE] border border-[#C6DBC9] rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_6px_18px_-6px_rgba(15,26,18,0.09),0_2px_6px_-2px_rgba(20,83,45,0.04)] ring-1 ring-inset ring-white/80"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold font-display text-[#0F1A12]">Egg Harvest History</h2>
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#425446]">
            <TrendingUp className="w-5 h-5 text-[#14532D]" />
            <span className="font-figures">{eggTotals.totalEggs.toLocaleString()} total eggs</span>
          </div>
        </div>

        {sortedEggs.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <p className="text-base font-medium text-[#2F4133]">
              No eggs recorded yet. Once laying begins around Week 18, tap above to record daily or
              weekly trays.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#C9D3CA]">
            {sortedEggs.map((log) => (
              <button
                key={log.id}
                type="button"
                onClick={() => onOpenEditEgg(log)}
                className="w-full text-left py-4 px-2 -mx-2 rounded-xl hover:bg-[#EEF2EE] transition-colors flex items-center justify-between gap-4 min-h-[72px]"
              >
                <div className="min-w-0">
                  <p className="text-lg font-bold text-[#0A140C] font-figures">
                    {log.traysCount} {log.traysCount === 1 ? 'Tray' : 'Trays'}
                    {log.looseEggs > 0 ? ` + ${log.looseEggs} eggs` : ''}
                  </p>
                  <p className="text-sm sm:text-base font-medium text-[#2F4133] truncate">
                    {log.periodType === 'weekly' ? 'Weekly' : 'Daily'} · {formatDateShort(log.date)}
                    {log.notes ? ` · ${log.notes}` : ''}
                  </p>
                </div>
                <span className="text-xl sm:text-2xl font-extrabold font-figures text-[#14532D] shrink-0">
                  {formatKes(log.totalIncomeKes)}
                </span>
              </button>
            ))}
          </div>
        )}
      </motion.section>
    </div>
  );
};
