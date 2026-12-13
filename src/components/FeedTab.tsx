import React, { useMemo } from 'react';
import { motion } from 'motion/react';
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
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="bg-gradient-to-br from-white via-[#FCFDFB] to-[#EEF5EE] border border-[#C6DBC9] rounded-3xl p-5 sm:p-6 space-y-5 shadow-[0_6px_18px_-6px_rgba(15,26,18,0.09),0_2px_6px_-2px_rgba(20,83,45,0.04)] ring-1 ring-inset ring-white/80"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-[#425446]">
              Daily Feed Recommendation ({farm.currentLiveChicks} Live Birds)
            </p>
            <div className="flex items-baseline gap-2.5 mt-1">
              <span className="text-4xl sm:text-5xl font-extrabold font-figures text-[#14532D]">
                {calc.dailyKgTotal.toFixed(1)} kg
              </span>
              <span className="text-base font-bold text-[#425446]">per day</span>
            </div>
            <p className="text-base sm:text-lg font-bold text-[#0F1A12] mt-2 font-figures">
              Bird Age: {calc.completedWeeks} wks, {calc.remainderDays} days (Week{' '}
              {calc.currentWeekNumber}) · {calc.gramsPerBird}g per bird
            </p>
          </div>
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#FFFDF4] to-[#FDEEC4] border border-[#E5C98B] flex items-center justify-center shrink-0 shadow-2xs">
            <FeedSackIcon className="w-11 h-11" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[#DCE6DD]">
          <div className="rounded-2xl bg-gradient-to-br from-[#FFFDF4] via-[#FEF6DC] to-[#FDECB8] border border-[#E5DEC9] p-4 shadow-[0_2px_8px_-3px_rgba(15,26,18,0.07)] ring-1 ring-inset ring-white/60">
            <p className="text-sm font-bold text-[#92400E]">Morning Feed (7:00 AM)</p>
            <p className="text-3xl font-extrabold font-figures text-[#0F1A12] mt-1">
              {calc.morningKg.toFixed(1)} kg
            </p>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-[#FFFDF4] via-[#FEF6DC] to-[#FDECB8] border border-[#E5DEC9] p-4 shadow-[0_2px_8px_-3px_rgba(15,26,18,0.07)] ring-1 ring-inset ring-white/60">
            <p className="text-sm font-bold text-[#92400E]">Afternoon Feed (3:00 PM)</p>
            <p className="text-3xl font-extrabold font-figures text-[#0F1A12] mt-1">
              {calc.afternoonKg.toFixed(1)} kg
            </p>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-[#F7FBFF] via-[#ECF5FD] to-[#DDECF9] border border-[#C9DCEB] p-4 shadow-[0_2px_8px_-3px_rgba(15,26,18,0.07)] ring-1 ring-inset ring-white/60">
            <p className="text-sm font-bold text-[#075985]">Clean Water Needed</p>
            <p className="text-3xl font-extrabold font-figures text-[#0F1A12] mt-1">
              ~{calc.waterLitersEstimate} Liters
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-r from-[#F4F8F4] to-[#E6F1E7] border border-[#C6DBC9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-base sm:text-lg font-bold text-[#0F1A12]">
              Stage Now: {calc.stageName} ({calc.feedType})
            </p>
            <p className="text-sm sm:text-base font-medium text-[#425446]">
              1 sack (70 kg) lasts ~<strong>{Math.round(calc.daysPer70KgSack)} days</strong> · 2
              sacks (140 kg) last ~<strong>{Math.round(calc.daysForTwoSacks)} days</strong>
            </p>
            <p className="text-sm sm:text-base font-medium text-[#425446]">Tip: {calc.note}</p>
          </div>
          <button
            type="button"
            onClick={onOpenAddFeedCost}
            className="min-h-[52px] px-5 py-3 rounded-xl bg-gradient-to-r from-[#1A6B3A] to-[#14532D] hover:from-[#14532D] hover:to-[#0C361C] active:scale-[0.98] text-white font-bold text-base transition-all shadow-xs whitespace-nowrap shrink-0"
          >
            Record Feed Purchase
          </button>
        </div>
      </motion.section>

      {/* Age-by-Age Kenyan Layers Chart — Payslip-Inspired Crisp Grid */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
        className="bg-white border border-[#C6DBC9] rounded-3xl overflow-hidden shadow-[0_6px_18px_-6px_rgba(15,26,18,0.09),0_2px_6px_-2px_rgba(20,83,45,0.04)] ring-1 ring-inset ring-white/80"
      >
        <div className="bg-gradient-to-r from-[#196A3B] via-[#14532D] to-[#0E3D20] border-b border-[#0E3D20] px-4 sm:px-5 py-4 text-white">
          <h2 className="text-xl font-bold font-display text-white">
            Layers Weekly Feed Guide ({farm.currentLiveChicks} Birds)
          </h2>
          <p className="text-sm font-medium text-[#FDE68A] mt-0.5">
            Highlighted row marks your flock&apos;s current week
          </p>
        </div>

        <table className="w-full table-fixed border-collapse">
          <thead>
            <tr className="bg-[#F4F7F4] border-b border-[#D0DDD2] text-xs sm:text-sm font-extrabold uppercase tracking-wide text-[#14532D]">
              <th className="w-[54%] py-3 px-3.5 text-left border-r border-[#D0DDD2]">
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
                ? 'bg-[#FEF3C7]'
                : idx % 2 === 1
                  ? 'bg-[#F8FAF8]'
                  : 'bg-white';

              return (
                <tr
                  key={row.week}
                  className={`${rowBg} border-b border-[#E4EBE4] last:border-b-0`}
                >
                    <td className="py-3.5 px-3.5 border-r border-[#E4EBE4] align-middle">
                      <p className="text-base sm:text-lg font-extrabold text-[#0F1A12] font-figures leading-snug">
                        Week {row.week}
                        {isCurrent && (
                          <span className="ml-1.5 text-sm font-extrabold uppercase text-[#B45309]">
                            · Now
                          </span>
                        )}
                      </p>
                      <p className="text-sm font-semibold text-[#425446] leading-snug mt-0.5">
                        {row.feedType}
                      </p>
                      <p className="text-sm font-bold font-figures text-[#425446] mt-0.5">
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
                      <p className="text-sm font-bold font-figures text-[#425446] mt-1.5">
                        {splitKg} AM + {splitKg} PM
                      </p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
      </motion.section>
    </div>
  );
};
