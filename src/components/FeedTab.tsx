import React, { useMemo } from 'react';
import { FarmDoc } from '../types';
import {
  COMMERCIAL_LAYERS_FEED_TABLE,
  getFlockAgeAndStage,
} from '../lib/poultryStandards';
import { FeedSackIcon } from './ChickenIcons';

interface FeedTabProps {
  farm: FarmDoc;
  onOpenAddFeedCost: () => void;
}

export const FeedTab: React.FC<FeedTabProps> = ({ farm, onOpenAddFeedCost }) => {
  const calc = useMemo(
    () => getFlockAgeAndStage(farm.arrivalDate, farm.currentLiveChicks),
    [farm.arrivalDate, farm.currentLiveChicks]
  );

  return (
    <div className="space-y-6">
      {/* Daily Ration Hero */}
      <section className="bg-white border border-[#E5E0D5] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#5A635B]">
              Daily Feed Recommendation ({farm.currentLiveChicks} Live Birds)
            </p>
            <div className="flex items-baseline gap-2.5 mt-1">
              <span className="text-4xl sm:text-5xl font-extrabold font-figures text-[#1F5E3B]">
                {calc.dailyKgTotal.toFixed(1)} kg
              </span>
              <span className="text-base font-semibold text-[#5A635B]">per day</span>
            </div>
            <p className="text-sm text-[#5A635B] mt-2">
              {calc.gramsPerBird}g per chicken · Week {calc.currentWeekNumber} ({calc.completedWeeks}{' '}
              wks, {calc.remainderDays} days)
            </p>
          </div>
          <div className="h-16 w-16 rounded-2xl bg-[#F2EFE6] flex items-center justify-center shrink-0">
            <FeedSackIcon className="w-11 h-11" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#E5E0D5]">
          <div className="rounded-xl bg-[#FAF8F3] border border-[#E5E0D5] p-4">
            <p className="text-xs font-semibold text-[#5A635B]">Morning Feed (7:00 AM)</p>
            <p className="text-2xl font-bold font-figures text-[#1C231D] mt-1">
              {calc.morningKg.toFixed(1)} kg
            </p>
          </div>
          <div className="rounded-xl bg-[#FAF8F3] border border-[#E5E0D5] p-4">
            <p className="text-xs font-semibold text-[#5A635B]">Afternoon Feed (3:00 PM)</p>
            <p className="text-2xl font-bold font-figures text-[#1C231D] mt-1">
              {calc.afternoonKg.toFixed(1)} kg
            </p>
          </div>
          <div className="rounded-xl bg-[#FAF8F3] border border-[#E5E0D5] p-4">
            <p className="text-xs font-semibold text-[#5A635B]">Clean Water Needed</p>
            <p className="text-2xl font-bold font-figures text-[#1C231D] mt-1">
              ~{calc.waterLitersEstimate} Liters
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-[#F2EFE6] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-base font-bold text-[#1C231D]">
              Stage Now: {calc.stageName} ({calc.feedType})
            </p>
            <p className="text-sm text-[#5A635B]">
              1 sack (70 kg) lasts ~<strong>{Math.round(calc.daysPer70KgSack)} days</strong> · 2
              sacks (140 kg) last ~<strong>{Math.round(calc.daysForTwoSacks)} days</strong>
            </p>
            <p className="text-sm text-[#5A635B]">Tip: {calc.note}</p>
          </div>
          <button
            type="button"
            onClick={onOpenAddFeedCost}
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#1F5E3B] text-white font-semibold text-sm hover:bg-[#17492D] transition-colors whitespace-nowrap shrink-0"
          >
            Record Feed Purchase
          </button>
        </div>
      </section>

      {/* Age-by-Age Kenyan Layers Chart */}
      <section className="bg-white border border-[#E5E0D5] rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold font-display text-[#1C231D]">
            Commercial Layers Weekly Feed Guide ({farm.currentLiveChicks} Birds)
          </h2>
          <p className="text-sm text-[#5A635B] mt-0.5">
            Highlighted row shows your flock&apos;s current week and daily kg target.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E0D5] text-xs font-semibold text-[#5A635B]">
                <th className="py-3 pr-3">Week</th>
                <th className="py-3 px-3">Stage &amp; Feed Type</th>
                <th className="py-3 px-3 text-right">Per Bird</th>
                <th className="py-3 pl-3 text-right">Total Daily</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D5] text-sm">
              {COMMERCIAL_LAYERS_FEED_TABLE.map((row) => {
                const isCurrent = row.week === calc.currentWeekNumber;
                const rowKg = ((farm.currentLiveChicks * row.gramsPerBirdPerDay) / 1000).toFixed(1);
                return (
                  <tr
                    key={row.week}
                    className={
                      isCurrent ? 'bg-[#1F5E3B]/10 font-semibold text-[#1C231D]' : 'text-[#1C231D]'
                    }
                  >
                    <td className="py-3 pr-3 whitespace-nowrap font-figures">
                      Wk {row.week} {isCurrent ? ' (Now)' : ''}
                    </td>
                    <td className="py-3 px-3">
                      <span className="block">{row.feedType}</span>
                      <span className="block text-xs text-[#5A635B] font-normal">
                        {row.stageName}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap font-figures">
                      {row.gramsPerBirdPerDay} g
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap font-figures font-bold text-[#1F5E3B]">
                      {rowKg} kg/day
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
