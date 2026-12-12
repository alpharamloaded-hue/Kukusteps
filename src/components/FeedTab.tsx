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
      <section className="bg-gradient-to-br from-[#FFFFFF] via-[#F0FDF4] to-[#FEF9C3]/75 border-2 border-[#16A34A] rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-[#14532D]">
              Daily Feed Recommendation ({farm.currentLiveChicks} Live Birds)
            </p>
            <div className="flex items-baseline gap-2.5 mt-1">
              <span className="text-4xl sm:text-5xl font-extrabold font-figures text-[#14532D]">
                {calc.dailyKgTotal.toFixed(1)} kg
              </span>
              <span className="text-base font-bold text-[#2F4133]">per day</span>
            </div>
            <p className="text-sm font-medium text-[#2F4133] mt-2">
              {calc.gramsPerBird}g per chicken · Week {calc.currentWeekNumber} ({calc.completedWeeks}{' '}
              wks, {calc.remainderDays} days)
            </p>
          </div>
          <div className="h-16 w-16 rounded-2xl bg-[#FEF3C7] border-2 border-[#D97706] flex items-center justify-center shrink-0">
            <FeedSackIcon className="w-11 h-11" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#86EFAC]">
          <div className="rounded-xl bg-[#FEF3C7] border-2 border-[#D97706] p-4">
            <p className="text-sm font-bold text-[#92400E]">Morning Feed (7:00 AM)</p>
            <p className="text-3xl font-extrabold font-figures text-[#78350F] mt-1">
              {calc.morningKg.toFixed(1)} kg
            </p>
          </div>
          <div className="rounded-xl bg-[#FFEDD5] border-2 border-[#EA580C] p-4">
            <p className="text-sm font-bold text-[#9A3412]">Afternoon Feed (3:00 PM)</p>
            <p className="text-3xl font-extrabold font-figures text-[#7C2D12] mt-1">
              {calc.afternoonKg.toFixed(1)} kg
            </p>
          </div>
          <div className="rounded-xl bg-[#E0F2FE] border-2 border-[#0284C7] p-4">
            <p className="text-sm font-bold text-[#075985]">Clean Water Needed</p>
            <p className="text-3xl font-extrabold font-figures text-[#0C4A6E] mt-1">
              ~{calc.waterLitersEstimate} Liters
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-[#E3EAE4] border border-[#B7C4B8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-base sm:text-lg font-bold text-[#0A140C]">
              Stage Now: {calc.stageName} ({calc.feedType})
            </p>
            <p className="text-sm sm:text-base font-medium text-[#2F4133]">
              1 sack (70 kg) lasts ~<strong>{Math.round(calc.daysPer70KgSack)} days</strong> · 2
              sacks (140 kg) last ~<strong>{Math.round(calc.daysForTwoSacks)} days</strong>
            </p>
            <p className="text-sm sm:text-base font-medium text-[#2F4133]">Tip: {calc.note}</p>
          </div>
          <button
            type="button"
            onClick={onOpenAddFeedCost}
            className="min-h-[52px] px-5 py-3 rounded-xl bg-[#14532D] text-white font-bold text-base hover:bg-[#0E3D20] transition-colors whitespace-nowrap shrink-0"
          >
            Record Feed Purchase
          </button>
        </div>
      </section>

      {/* Age-by-Age Kenyan Layers Chart — Payslip-Inspired Crisp Grid */}
      <section className="bg-[#DCFCE7] border-2 border-[#16A34A] rounded-3xl p-3 sm:p-4 shadow-xs">
        <div className="bg-white border-2 border-[#15803D] rounded-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-[#14532D] to-[#15803D] border-b-2 border-[#0E3D20] px-4 py-3.5 text-white">
            <h2 className="text-xl font-bold font-display text-white">
              Layers Weekly Feed Guide ({farm.currentLiveChicks} Birds)
            </h2>
            <p className="text-sm font-semibold text-[#FEF08A] mt-0.5">
              Yellow row marks your flock&apos;s current week · 100% fits your screen
            </p>
          </div>

          <table className="w-full table-fixed border-collapse">
            <thead>
              <tr className="bg-[#F0FDF4] border-b-2 border-[#B5C6AE] text-xs sm:text-sm font-extrabold uppercase tracking-wide text-[#14532D]">
                <th className="w-[54%] py-3 px-3.5 text-left border-r border-[#C9D3CA]">
                  Week &amp; Feed
                </th>
                <th className="w-[46%] py-3 px-3.5 text-right">
                  Daily Target
                </th>
              </tr>
            </thead>
            <tbody>
              {COMMERCIAL_LAYERS_FEED_TABLE.map((row, idx) => {
                const isCurrent = row.week === calc.currentWeekNumber;
                const dailyKgNum = (farm.currentLiveChicks * row.gramsPerBirdPerDay) / 1000;
                const rowKg = dailyKgNum.toFixed(1);
                const splitKg = (dailyKgNum / 2).toFixed(1);
                const rowBg = isCurrent
                  ? 'bg-[#FEF08A]'
                  : idx % 2 === 1
                    ? 'bg-[#F0FDF4]'
                    : 'bg-white';

                return (
                  <tr
                    key={row.week}
                    className={`${rowBg} border-b border-[#C9D3CA] last:border-b-0`}
                  >
                    <td className="py-3.5 px-3.5 border-r border-[#C9D3CA] align-middle">
                      <p className="text-base sm:text-lg font-extrabold text-[#0A140C] font-figures leading-snug">
                        Week {row.week}
                        {isCurrent && (
                          <span className="ml-1.5 text-sm font-extrabold uppercase text-[#B45309]">
                            · Now
                          </span>
                        )}
                      </p>
                      <p className="text-sm font-semibold text-[#2F4133] leading-snug mt-0.5">
                        {row.feedType}
                      </p>
                      <p className="text-sm font-bold font-figures text-[#2F4133] mt-0.5">
                        {row.gramsPerBirdPerDay} g / bird
                      </p>
                    </td>
                    <td className="py-3.5 px-3.5 text-right align-middle">
                      <p
                        className={`text-2xl sm:text-3xl font-extrabold font-figures leading-none ${
                          isCurrent ? 'text-[#92400E]' : 'text-[#14532D]'
                        }`}
                      >
                        {rowKg} kg
                      </p>
                      <p className="text-sm font-bold font-figures text-[#2F4133] mt-1.5">
                        {splitKg} AM + {splitKg} PM
                      </p>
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
