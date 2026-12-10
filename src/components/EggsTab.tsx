import React, { useMemo } from 'react';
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
      <section className="bg-white border border-[#E5E0D5] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#5A635B]">
              Egg Laying &amp; Break-Even Tracker
            </p>
            {brokeEven ? (
              <p className="text-3xl sm:text-4xl font-extrabold font-figures text-[#1F5E3B] mt-1">
                Profit: {formatKes(netProfit)}
              </p>
            ) : (
              <p className="text-3xl sm:text-4xl font-extrabold font-figures text-[#1C231D] mt-1">
                {formatKes(remainingToBreakEven)} to break even
              </p>
            )}
            <p className="text-sm text-[#5A635B] mt-1.5">
              {calc.currentWeekNumber < 18
                ? `Birds are Week ${calc.currentWeekNumber} — first eggs usually start around Week 18 (${expectedLayingDate})`
                : `Flock is in ${calc.stageName} · 1 tray = 30 eggs`}
            </p>
          </div>
          <div className="h-16 w-16 rounded-2xl bg-[#F2EFE6] flex items-center justify-center shrink-0">
            <EggTrayIcon className="w-11 h-11" />
          </div>
        </div>

        {/* Break-Even Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm font-semibold">
            <span className="text-[#5A635B]">Break-Even Progress</span>
            <span className="font-figures text-[#1F5E3B]">{progressPct}%</span>
          </div>
          <div className="h-4 w-full rounded-full bg-[#F2EFE6] overflow-hidden">
            <div
              className="h-full bg-[#1F5E3B] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A635B]">
            <span className="font-figures">Egg Income: {formatKes(eggTotals.income)}</span>
            <span className="font-figures">Total Farm Costs: {formatKes(totalCostKes)}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#E5E0D5]">
          <div className="rounded-xl bg-[#FAF8F3] border border-[#E5E0D5] p-4">
            <p className="text-xs font-semibold text-[#5A635B]">Total Trays Collected</p>
            <p className="text-2xl font-bold font-figures text-[#1C231D] mt-1">
              {eggTotals.totalTrays}
              {eggTotals.remainderLoose > 0 ? (
                <span className="text-sm font-normal text-[#5A635B]">
                  {' '}
                  +{eggTotals.remainderLoose} eggs
                </span>
              ) : null}
            </p>
          </div>
          <div className="rounded-xl bg-[#FAF8F3] border border-[#E5E0D5] p-4">
            <p className="text-xs font-semibold text-[#5A635B]">Total Egg Income</p>
            <p className="text-2xl font-bold font-figures text-[#1F5E3B] mt-1">
              {formatKes(eggTotals.income)}
            </p>
          </div>
          <div className="rounded-xl bg-[#FAF8F3] border border-[#E5E0D5] p-4">
            <p className="text-xs font-semibold text-[#5A635B]">
              Trays Left to Break Even (@ {formatKes(trayPrice)})
            </p>
            <p className="text-2xl font-bold font-figures text-[#1C231D] mt-1">
              {brokeEven ? '0 trays' : `${estimatedTraysNeeded} trays`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAddEgg}
          className="w-full min-h-[54px] rounded-xl bg-[#1F5E3B] text-white font-semibold text-base px-4 py-3 hover:bg-[#17492D] transition-colors flex items-center justify-center gap-2"
        >
          <Plus className="w-5 h-5 shrink-0" />
          <span>Record Eggs Collected (Daily or Weekly)</span>
        </button>
      </section>

      {/* Egg Logs List */}
      <section className="bg-white border border-[#E5E0D5] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold font-display text-[#1C231D]">Egg Harvest History</h2>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5A635B]">
            <TrendingUp className="w-4 h-4 text-[#1F5E3B]" />
            <span className="font-figures">{eggTotals.totalEggs.toLocaleString()} total eggs</span>
          </div>
        </div>

        {sortedEggs.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <p className="text-base text-[#5A635B]">
              No eggs recorded yet. Once laying begins around Week 18, tap above to record daily or
              weekly trays.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E5E0D5]">
            {sortedEggs.map((log) => (
              <button
                key={log.id}
                type="button"
                onClick={() => onOpenEditEgg(log)}
                className="w-full text-left py-3.5 px-2 -mx-2 rounded-xl hover:bg-[#FAF8F3] transition-colors flex items-center justify-between gap-4 min-h-[64px]"
              >
                <div className="min-w-0">
                  <p className="text-base font-bold text-[#1C231D]">
                    {log.traysCount} {log.traysCount === 1 ? 'Tray' : 'Trays'}
                    {log.looseEggs > 0 ? ` + ${log.looseEggs} eggs` : ''}
                  </p>
                  <p className="text-sm text-[#5A635B] truncate">
                    {log.periodType === 'weekly' ? 'Weekly' : 'Daily'} · {formatDateShort(log.date)}
                    {log.notes ? ` · ${log.notes}` : ''}
                  </p>
                </div>
                <span className="text-base font-bold font-figures text-[#1F5E3B] shrink-0">
                  {formatKes(log.totalIncomeKes)}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
