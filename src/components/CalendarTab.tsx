import React, { useMemo, useState } from 'react';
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
        <section className="bg-[#FEF3C7] border-2 border-[#D97706] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="space-y-1">
            <p className="text-xs font-extrabold tracking-wide text-[#92400E]">NEXT VACCINE DUE</p>
            <h2 className="text-xl font-bold font-display text-[#0A140C]">
              {nextVaccine.name}
            </h2>
            <p className="text-base font-medium text-[#0A140C]">
              Date: <strong>{formatDateShort(nextVaccine.scheduledDate)}</strong> ·{' '}
              {(() => {
                const diff = daysUntil(nextVaccine.scheduledDate);
                if (diff === 0) return 'Due Today!';
                if (diff < 0) return `${Math.abs(diff)} day(s) overdue`;
                return `In ${diff} day(s)`;
              })()}
            </p>
            <p className="text-sm font-medium text-[#2F4133]">Method: {nextVaccine.method}</p>
          </div>
          <button
            type="button"
            onClick={() => onCompleteVaccine(nextVaccine)}
            className="min-h-[52px] px-5 py-3 rounded-xl bg-[#14532D] text-white font-bold text-base hover:bg-[#0E3D20] transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            Mark Done &amp; Save Cost
          </button>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Monthly Farm Calendar */}
        <section className="lg:col-span-6 bg-white border-2 border-[#B7C4B8] rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-[#14532D]" />
              <h2 className="text-lg font-bold font-display text-[#0A140C]">{monthTitle}</h2>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
                }
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border-2 border-[#B7C4B8] bg-[#EEF2EE] text-[#0A140C] hover:bg-[#E3EAE4]"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
                }
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border-2 border-[#B7C4B8] bg-[#EEF2EE] text-[#0A140C] hover:bg-[#E3EAE4]"
                aria-label="Next month"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-[#2F4133]">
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
                  className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-base sm:text-lg font-figures transition-colors border-2 ${
                    isSelected
                      ? 'bg-[#14532D] text-white border-[#14532D] font-extrabold'
                      : hasDueVaccine
                        ? 'bg-[#FEF08A] text-[#0A140C] border-[#D97706] font-extrabold'
                        : hasDoneVaccine
                          ? 'bg-[#DCFCE7] text-[#14532D] border-[#16A34A] font-extrabold'
                          : hasLoss
                            ? 'bg-[#FFE4E6] text-[#9F1239] border-[#E11D48] font-extrabold'
                            : hasOtherEvent
                              ? 'bg-[#E0F2FE] text-[#075985] border-[#0284C7] font-bold'
                              : isToday
                                ? 'bg-[#E2ECD9] text-[#0A140C] border-[#14532D] font-extrabold'
                                : 'bg-white text-[#0A140C] border-transparent hover:bg-[#EFF5EA]'
                  }`}
                >
                  <span>{dayNum}</span>
                  {dayEvents.length > 0 && (
                    <span
                      className={`text-[10px] leading-none font-sans font-extrabold ${
                        isSelected
                          ? 'text-[#FBBF24]'
                          : hasDueVaccine
                            ? 'text-[#B45309]'
                            : hasDoneVaccine
                              ? 'text-[#14532D]'
                              : hasLoss
                                ? 'text-[#BE123C]'
                                : 'text-[#0369A1]'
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
          <div className="pt-3 border-t border-[#C9D3CA] space-y-2">
            <p className="text-sm font-bold text-[#0A140C]">
              Events on {formatDateShort(selectedDay)}
            </p>
            {selectedEvents.length === 0 ? (
              <p className="text-sm font-medium text-[#2F4133]">No farm events logged on this date.</p>
            ) : (
              <ul className="space-y-1.5">
                {selectedEvents.map((ev, i) => (
                  <li
                    key={i}
                    className="text-sm font-semibold text-[#0A140C] bg-[#EEF2EE] border-2 border-[#B7C4B8] rounded-xl px-3.5 py-2.5"
                  >
                    {ev.label}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Full Kenyan Layer Vaccination Order */}
        <section className="lg:col-span-6 bg-white border-2 border-[#B7C4B8] rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold font-display text-[#0A140C]">
                Kenyan Vaccine Order
              </h2>
              <p className="text-sm font-medium text-[#2F4133]">
                Tap any upcoming vaccine to mark it done and save its cost.
              </p>
            </div>
            <button
              type="button"
              onClick={onAddVaccine}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border-2 border-[#14532D] bg-[#E3EAE4] text-sm font-bold text-[#14532D] hover:bg-[#14532D] hover:text-white transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Vaccine</span>
            </button>
          </div>

          <div className="divide-y divide-[#C9D3CA]">
            {sortedVaccines.map((vax) => {
              const isDone = vax.status === 'completed';
              return (
                <div
                  key={vax.id}
                  className="py-3.5 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`mt-0.5 h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border-2 ${
                        isDone
                          ? 'bg-[#DCFCE7] border-[#16A34A] text-[#14532D]'
                          : 'bg-[#FEF08A] border-[#D97706] text-[#B45309]'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <Syringe className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-base font-bold text-[#0A140C]">{vax.name}</p>
                      <p className="text-sm font-medium text-[#2F4133]">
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
                        className="min-h-[44px] px-3.5 py-2 rounded-xl border-2 border-[#B7C4B8] bg-[#EEF2EE] text-base sm:text-lg font-extrabold font-figures text-[#14532D] hover:bg-[#E3EAE4]"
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
        </section>
      </div>
    </div>
  );
};
