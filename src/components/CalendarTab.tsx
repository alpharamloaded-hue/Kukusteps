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
        <section className="bg-white border border-amber-300 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold text-[#D97706]">NEXT VACCINE DUE</p>
            <h2 className="text-xl font-bold font-display text-[#1C231D]">
              {nextVaccine.name}
            </h2>
            <p className="text-base text-[#1C231D]">
              Date: <strong>{formatDateShort(nextVaccine.scheduledDate)}</strong> ·{' '}
              {(() => {
                const diff = daysUntil(nextVaccine.scheduledDate);
                if (diff === 0) return 'Due Today!';
                if (diff < 0) return `${Math.abs(diff)} day(s) overdue`;
                return `In ${diff} day(s)`;
              })()}
            </p>
            <p className="text-sm text-[#5A635B]">Method: {nextVaccine.method}</p>
          </div>
          <button
            type="button"
            onClick={() => onCompleteVaccine(nextVaccine)}
            className="min-h-[52px] px-5 py-3 rounded-xl bg-[#1F5E3B] text-white font-semibold text-base hover:bg-[#17492D] transition-colors whitespace-nowrap shrink-0"
          >
            Mark Done &amp; Save Cost
          </button>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Monthly Farm Calendar */}
        <section className="lg:col-span-6 bg-white border border-[#E5E0D5] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-[#1F5E3B]" />
              <h2 className="text-lg font-bold font-display text-[#1C231D]">{monthTitle}</h2>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
                }
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E5E0D5] hover:bg-[#F2EFE6]"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
                }
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E5E0D5] hover:bg-[#F2EFE6]"
                aria-label="Next month"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-[#5A635B]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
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

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDay(iso)}
                  className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-sm font-figures transition-colors border ${
                    isSelected
                      ? 'bg-[#1F5E3B] text-white border-[#1F5E3B] font-bold'
                      : hasDueVaccine
                        ? 'bg-amber-50 text-[#1C231D] border-amber-300 font-bold'
                        : isToday
                          ? 'bg-[#F2EFE6] text-[#1C231D] border-[#1F5E3B] font-bold'
                          : 'bg-white text-[#1C231D] border-transparent hover:bg-[#FAF8F3]'
                  }`}
                >
                  <span>{dayNum}</span>
                  {dayEvents.length > 0 && (
                    <span
                      className={`text-[10px] leading-none font-sans font-bold ${
                        isSelected
                          ? 'text-white'
                          : hasDueVaccine
                            ? 'text-[#D97706]'
                            : hasDoneVaccine
                              ? 'text-[#1F5E3B]'
                              : 'text-[#5A635B]'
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
          <div className="pt-3 border-t border-[#E5E0D5] space-y-2">
            <p className="text-sm font-bold text-[#1C231D]">
              Events on {formatDateShort(selectedDay)}
            </p>
            {selectedEvents.length === 0 ? (
              <p className="text-sm text-[#5A635B]">No farm events logged on this date.</p>
            ) : (
              <ul className="space-y-1.5">
                {selectedEvents.map((ev, i) => (
                  <li
                    key={i}
                    className="text-sm text-[#1C231D] bg-[#FAF8F3] border border-[#E5E0D5] rounded-xl px-3.5 py-2.5"
                  >
                    {ev.label}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Full Kenyan Layer Vaccination Order */}
        <section className="lg:col-span-6 bg-white border border-[#E5E0D5] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold font-display text-[#1C231D]">
                Kenyan Vaccine Order
              </h2>
              <p className="text-sm text-[#5A635B]">
                Tap any upcoming vaccine to mark it done and save its cost.
              </p>
            </div>
            <button
              type="button"
              onClick={onAddVaccine}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] text-sm font-semibold text-[#1C231D] hover:bg-[#F2EFE6] flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Vaccine</span>
            </button>
          </div>

          <div className="divide-y divide-[#E5E0D5]">
            {sortedVaccines.map((vax) => {
              const isDone = vax.status === 'completed';
              return (
                <div
                  key={vax.id}
                  className="py-3.5 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`mt-0.5 h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isDone ? 'bg-[#1F5E3B]/10 text-[#1F5E3B]' : 'bg-amber-100 text-[#D97706]'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <Syringe className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-base font-bold text-[#1C231D]">{vax.name}</p>
                      <p className="text-sm text-[#5A635B]">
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
                        className="min-h-[44px] px-3 py-1.5 rounded-xl text-sm font-bold font-figures text-[#1F5E3B] hover:bg-[#F2EFE6]"
                      >
                        {vax.costKes > 0 ? formatKes(vax.costKes) : 'Edit'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onCompleteVaccine(vax)}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#1F5E3B] text-white text-sm font-semibold hover:bg-[#17492D] whitespace-nowrap"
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
