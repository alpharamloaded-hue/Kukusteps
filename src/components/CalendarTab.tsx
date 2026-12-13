import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Plus, Syringe } from 'lucide-react';
import { ExpenseDoc, FarmDoc, MortalityLogDoc, VaccineDoc } from '../types';
import { formatDateShort, formatKes, todayIsoDate } from '../lib/poultryStandards';

interface CalendarTabProps {
  farm: FarmDoc;
  vaccines: VaccineDoc[];
  expenses: ExpenseDoc[];
  mortalityLogs: MortalityLogDoc[];
  onCompleteVaccine: (vax: VaccineDoc) => void;
  onAddVaccine: () => void;
}

export const CalendarTab: React.FC<CalendarTabProps> = ({
  farm,
  vaccines,
  expenses,
  mortalityLogs,
  onCompleteVaccine,
  onAddVaccine,
}) => {
  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState<string>(todayIsoDate());

  const sortedVaccines = useMemo(
    () => [...vaccines].sort((a, b) => a.orderIndex - b.orderIndex),
    [vaccines]
  );

  const upcomingVaccines = useMemo(
    () =>
      sortedVaccines
        .filter((v) => v.status === 'upcoming')
        .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate)),
    [sortedVaccines]
  );

  const nextVaccine = upcomingVaccines[0] || null;

  const daysUntil = (dateStr: string): number => {
    const [y, m, d] = dateStr.split('-').map(Number);
    const target = Date.UTC(y, (m || 1) - 1, d || 1);
    const now = new Date();
    const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((target - todayUtc) / (1000 * 60 * 60 * 24));
  };

  // Map date -> events for calendar dots/markers
  const eventsByDate = useMemo(() => {
    const map: Record<
      string,
      { label: string; kind: 'arrival' | 'vaccine_done' | 'vaccine_due' | 'feed' | 'loss' }[]
    > = {};

    const push = (
      date: string,
      label: string,
      kind: 'arrival' | 'vaccine_done' | 'vaccine_due' | 'feed' | 'loss'
    ) => {
      if (!date) return;
      if (!map[date]) map[date] = [];
      map[date].push({ label, kind });
    };

    push(farm.arrivalDate, `Chicks Arrived (${farm.initialChicks} birds)`, 'arrival');

    for (const vax of vaccines) {
      const d = vax.status === 'completed' && vax.completedDate ? vax.completedDate : vax.scheduledDate;
      push(
        d,
        `${vax.name}${vax.costKes > 0 ? ` (${formatKes(vax.costKes)})` : ''}`,
        vax.status === 'completed' ? 'vaccine_done' : 'vaccine_due'
      );
    }

    for (const exp of expenses) {
      if (exp.category === 'feed') {
        push(
          exp.date,
          `Feed: ${exp.title}${exp.amountKes > 0 ? ` (${formatKes(exp.amountKes)})` : ' (Add Price)'}`,
          'feed'
        );
      }
    }

    for (const mort of mortalityLogs) {
      push(mort.date, `Loss: ${mort.countDied} died (${mort.reason})`, 'loss');
    }

    return map;
  }, [farm.arrivalDate, farm.initialChicks, vaccines, expenses, mortalityLogs]);

  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      cells.push(`${year}-${mm}-${dd}`);
    }
    return cells;
  }, [viewMonth]);

  const monthTitle = viewMonth.toLocaleDateString('en-KE', {
    month: 'long',
    year: 'numeric',
  });

  const selectedEvents = eventsByDate[selectedDay] || [];

  return (
    <div className="space-y-6">
      {/* Next Vaccine Alert Card */}
      {nextVaccine && (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="bg-gradient-to-r from-[#FFFDF5] via-[#FEF6D8] to-[#FDEBB2] border border-[#E5C98B] rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_6px_18px_-6px_rgba(180,83,9,0.14),0_2px_6px_-2px_rgba(15,26,18,0.05)] ring-1 ring-inset ring-white/75"
        >
          <div className="space-y-1">
            <p className="text-xs font-extrabold tracking-wide text-[#92400E]">NEXT VACCINE DUE</p>
            <h2 className="text-xl font-bold font-display text-[#0F1A12]">
              {nextVaccine.name}
            </h2>
            <p className="text-base font-medium text-[#0F1A12]">
              Date: <strong>{formatDateShort(nextVaccine.scheduledDate)}</strong> ·{' '}
              {(() => {
                const diff = daysUntil(nextVaccine.scheduledDate);
                if (diff === 0) return 'Due Today!';
                if (diff < 0) return `${Math.abs(diff)} day(s) overdue`;
                return `In ${diff} day(s)`;
              })()}
            </p>
            <p className="text-sm font-medium text-[#425446]">Method: {nextVaccine.method}</p>
          </div>
          <button
            type="button"
            onClick={() => onCompleteVaccine(nextVaccine)}
            className="min-h-[52px] px-5 py-3 rounded-xl bg-gradient-to-r from-[#1A6B3A] to-[#14532D] hover:from-[#14532D] hover:to-[#0C361C] active:scale-[0.98] text-white font-bold text-base transition-all shadow-xs whitespace-nowrap shrink-0"
          >
            Mark Done &amp; Save Cost
          </button>
        </motion.section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Monthly Farm Calendar */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 bg-gradient-to-br from-white via-[#FCFDFB] to-[#EEF5EE] border border-[#C6DBC9] rounded-3xl p-5 space-y-4 shadow-[0_6px_18px_-6px_rgba(15,26,18,0.09),0_2px_6px_-2px_rgba(20,83,45,0.04)] ring-1 ring-inset ring-white/80"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-[#14532D]" />
              <h2 className="text-lg font-bold font-display text-[#0F1A12]">{monthTitle}</h2>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
                }
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#D0DDD2] bg-[#F4F7F4] text-[#0F1A12] hover:bg-[#E9EFE8]"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
                }
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#D0DDD2] bg-[#F4F7F4] text-[#0F1A12] hover:bg-[#E9EFE8]"
                aria-label="Next month"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-[#425446]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((iso, idx) => {
              if (!iso) {
                return <div key={`empty-${idx}`} className="min-h-[46px]" />;
              }
              const dayNum = Number(iso.split('-')[2]);
              const dayEvents = eventsByDate[iso] || [];
              const isSelected = iso === selectedDay;
              const isToday = iso === todayIsoDate();
              const hasDueVaccine = dayEvents.some((e) => e.kind === 'vaccine_due');
              const hasDoneVaccine = dayEvents.some((e) => e.kind === 'vaccine_done');
              const hasLoss = dayEvents.some((e) => e.kind === 'loss');
              const hasOtherEvent = dayEvents.length > 0 && !hasDueVaccine && !hasDoneVaccine && !hasLoss;

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDay(iso)}
                  className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-base sm:text-lg font-figures transition-colors border ${
                    isSelected
                      ? 'bg-[#14532D] text-white border-[#14532D] font-extrabold'
                      : hasDueVaccine
                        ? 'bg-[#FEF3C7] text-[#0F1A12] border-[#E5C98B] font-extrabold'
                        : hasDoneVaccine
                          ? 'bg-[#EEF5EF] text-[#14532D] border-[#C6DBC9] font-extrabold'
                          : hasLoss
                            ? 'bg-[#FDF4F4] text-[#B91C1C] border-[#ECCACA] font-extrabold'
                            : hasOtherEvent
                              ? 'bg-[#F3F8FC] text-[#075985] border-[#C9DCEB] font-bold'
                              : isToday
                                ? 'bg-[#E9EFE8] text-[#0F1A12] border-[#14532D] font-extrabold'
                                : 'bg-white text-[#0F1A12] border-transparent hover:bg-[#F4F6F3]'
                  }`}
                >
                  <span>{dayNum}</span>
                  {dayEvents.length > 0 && (
                    <span
                      className={`text-[10px] leading-none font-sans font-extrabold ${
                        isSelected
                          ? 'text-[#FDE68A]'
                          : hasDueVaccine
                            ? 'text-[#92400E]'
                            : hasDoneVaccine
                              ? 'text-[#14532D]'
                              : hasLoss
                                ? 'text-[#B91C1C]'
                                : 'text-[#075985]'
                      }`}
                    >
                      {hasDueVaccine ? 'VAX' : `${dayEvents.length}•`}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected Day Events */}
          <div className="pt-3 border-t border-[#E4EBE4] space-y-2">
            <p className="text-sm font-bold text-[#0F1A12]">
              Events on {formatDateShort(selectedDay)}
            </p>
            {selectedEvents.length === 0 ? (
              <p className="text-sm font-medium text-[#425446]">No farm events logged on this date.</p>
            ) : (
              <ul className="space-y-1.5">
                {selectedEvents.map((ev, i) => (
                  <li
                    key={i}
                    className="text-sm font-semibold text-[#0F1A12] bg-[#F4F7F4] border border-[#D0DDD2] rounded-xl px-3.5 py-2.5"
                  >
                    {ev.label}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </motion.section>

        {/* Full Kenyan Layer Vaccination Order */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 bg-gradient-to-br from-white via-[#FCFDFB] to-[#EEF5EE] border border-[#C6DBC9] rounded-3xl p-5 space-y-4 shadow-[0_6px_18px_-6px_rgba(15,26,18,0.09),0_2px_6px_-2px_rgba(20,83,45,0.04)] ring-1 ring-inset ring-white/80"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold font-display text-[#0F1A12]">
                Kenyan Vaccine Order
              </h2>
              <p className="text-sm font-medium text-[#425446]">
                Tap any upcoming vaccine to mark it done and save its cost.
              </p>
            </div>
            <button
              type="button"
              onClick={onAddVaccine}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#14532D] bg-[#F2F7F3] text-sm font-bold text-[#14532D] hover:bg-[#14532D] hover:text-white transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Vaccine</span>
            </button>
          </div>

          <div className="divide-y divide-[#E4EBE4]">
            {sortedVaccines.map((vax) => {
              const isDone = vax.status === 'completed';
              return (
                <div
                  key={vax.id}
                  className="py-3.5 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`mt-0.5 h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border ${
                        isDone
                          ? 'bg-[#EEF5EF] border-[#C6DBC9] text-[#14532D]'
                          : 'bg-[#FFFBF0] border-[#E5C98B] text-[#92400E]'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <Syringe className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-base font-bold text-[#0F1A12]">{vax.name}</p>
                      <p className="text-sm font-medium text-[#425446]">
                        {isDone
                          ? `Done ${formatDateShort(vax.completedDate || vax.scheduledDate)}`
                          : `Due ${formatDateShort(vax.scheduledDate)}`}{' '}
                        · {vax.method}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    {isDone ? (
                      <button
                        type="button"
                        onClick={() => onCompleteVaccine(vax)}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D0DDD2] bg-[#F4F7F4] text-base sm:text-lg font-extrabold font-figures text-[#14532D] hover:bg-[#E9EFE8]"
                      >
                        {vax.costKes > 0 ? formatKes(vax.costKes) : 'Edit'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onCompleteVaccine(vax)}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#14532D] text-white text-sm font-bold hover:bg-[#0E3D20] whitespace-nowrap"
                      >
                        Mark Done
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>
      </div>
    </div>
  );
};
