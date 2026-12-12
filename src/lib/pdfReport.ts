import {
  EggLogDoc,
  ExpenseCategory,
  ExpenseDoc,
  FarmDoc,
  MortalityLogDoc,
  VaccineDoc,
} from '../types';
import {
  CATEGORY_LABELS,
  formatDateShort,
  formatKes,
  getFlockAgeAndStage,
  todayIsoDate,
} from './poultryStandards';

interface ReportPayload {
  farm: FarmDoc;
  expenses: ExpenseDoc[];
  mortalityLogs: MortalityLogDoc[];
  vaccines: VaccineDoc[];
  eggLogs: EggLogDoc[];
}

export async function downloadFarmReportPdf({
  farm,
  expenses,
  mortalityLogs,
  vaccines,
  eggLogs,
}: ReportPayload): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 18;
    }
  };

  const drawDivider = () => {
    doc.setDrawColor(215, 210, 198);
    doc.setLineWidth(0.4);
    doc.line(margin, y, pageWidth - margin, y);
    y += 6;
  };

  const drawSectionHeading = (title: string) => {
    ensureSpace(18);
    doc.setFillColor(31, 94, 59);
    doc.rect(margin, y, contentWidth, 9, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(title, margin + 3, y + 6.3);
    doc.setTextColor(28, 35, 29);
    y += 14;
  };

  const calc = getFlockAgeAndStage(farm.arrivalDate, farm.currentLiveChicks);
  const totalDied = Math.max(0, farm.initialChicks - farm.currentLiveChicks);

  const totals: Record<ExpenseCategory, number> = {
    chicks: 0,
    feed: 0,
    vaccine: 0,
    medicine: 0,
    extra: 0,
  };
  for (const exp of expenses) {
    totals[exp.category] += exp.amountKes;
  }
  const grandTotalCost =
    totals.chicks + totals.feed + totals.vaccine + totals.medicine + totals.extra;
  const costPerBird = farm.currentLiveChicks > 0 ? grandTotalCost / farm.currentLiveChicks : 0;

  const totalTrays = eggLogs.reduce((acc, item) => acc + item.traysCount, 0);
  const totalLoose = eggLogs.reduce((acc, item) => acc + item.looseEggs, 0);
  const totalEggIncome = eggLogs.reduce((acc, item) => acc + item.totalIncomeKes, 0);
  const netBalance = totalEggIncome - grandTotalCost;

  // Big Header Banner
  doc.setFillColor(31, 94, 59);
  doc.rect(0, 0, pageWidth, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('KukuTrack Farm Report', margin, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text(
    `${farm.name}   |   Date: ${formatDateShort(todayIsoDate())}   |   Commercial Layers`,
    margin,
    24
  );

  doc.setTextColor(28, 35, 29);
  y = 42;

  // Section 1: Big Flock & Feed Numbers
  drawSectionHeading('1. FLOCK STATUS & DAILY FEED');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(`Live Chickens: ${farm.currentLiveChicks} out of ${farm.initialChicks}`, margin, y);
  y += 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.text(`Arrival Date: ${formatDateShort(farm.arrivalDate)}   |   Total Died: ${totalDied}`, margin, y);
  y += 7;
  doc.text(
    `Current Age: ${calc.completedWeeks} Weeks, ${calc.remainderDays} Days (Day ${calc.ageDays})`,
    margin,
    y
  );
  y += 7;
  doc.text(`Stage: ${calc.stageName} (${calc.feedType})`, margin, y);
  y += 8;

  doc.setFillColor(242, 239, 230);
  doc.rect(margin, y, contentWidth, 14, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(
    `Feed Needed Today: ${calc.dailyKgTotal.toFixed(1)} kg/day  (${calc.morningKg.toFixed(1)} kg AM + ${calc.afternoonKg.toFixed(1)} kg PM)`,
    margin + 3,
    y + 9
  );
  y += 20;

  // Section 2: Big Cost Breakdown
  drawSectionHeading('2. TOTAL FARM COSTS (KES)');
  const categories: ExpenseCategory[] = ['feed', 'vaccine', 'medicine', 'extra', 'chicks'];
  for (const cat of categories) {
    ensureSpace(9);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(13);
    doc.text(CATEGORY_LABELS[cat], margin + 2, y);
    doc.setFont('helvetica', 'bold');
    doc.text(formatKes(totals[cat]), pageWidth - margin - 2, y, { align: 'right' });
    y += 8;
  }
  drawDivider();
  ensureSpace(18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('GRAND TOTAL SPENT:', margin + 2, y);
  doc.text(formatKes(grandTotalCost), pageWidth - margin - 2, y, { align: 'right' });
  y += 8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.text(`Cost per Live Bird: ${formatKes(costPerBird)}`, margin + 2, y);
  y += 12;

  // Section 3: Egg Laying & Break-Even Summary
  drawSectionHeading('3. EGGS & BREAK-EVEN SUMMARY');
  ensureSpace(26);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.text(
    `Total Eggs Collected: ${totalTrays} Trays${totalLoose > 0 ? ` + ${totalLoose} loose eggs` : ''}`,
    margin + 2,
    y
  );
  y += 8;
  doc.text(`Total Egg Income: ${formatKes(totalEggIncome)}`, margin + 2, y);
  y += 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  if (netBalance >= 0) {
    doc.setTextColor(31, 94, 59);
    doc.text(`BREAK-EVEN REACHED! Net Profit: ${formatKes(netBalance)}`, margin + 2, y);
  } else {
    doc.setTextColor(185, 28, 28);
    doc.text(`Remaining to Break Even: ${formatKes(Math.abs(netBalance))}`, margin + 2, y);
  }
  doc.setTextColor(28, 35, 29);
  y += 12;

  // Section 4: Mortality History
  drawSectionHeading('4. CHICK LOSSES RECORD');
  if (mortalityLogs.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.text('No chick losses recorded.', margin + 2, y);
    y += 10;
  } else {
    const sortedMort = [...mortalityLogs].sort((a, b) => a.date.localeCompare(b.date));
    for (const item of sortedMort) {
      ensureSpace(9);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text(`${formatDateShort(item.date)}  —  ${item.countDied} died`, margin + 2, y);
      doc.setFont('helvetica', 'normal');
      const reasonLine = doc.splitTextToSize(`Reason: ${item.reason}`, contentWidth - 4);
      y += 6;
      ensureSpace(reasonLine.length * 6);
      doc.text(reasonLine, margin + 4, y);
      y += reasonLine.length * 6 + 3;
    }
  }
  y += 4;

  // Section 5: Vaccine Schedule
  drawSectionHeading('5. KENYAN LAYER VACCINES');
  const sortedVax = [...vaccines].sort((a, b) => a.orderIndex - b.orderIndex);
  for (const vax of sortedVax) {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    const statusLabel = vax.status === 'completed' ? 'DONE' : 'DUE';
    doc.text(
      `[${statusLabel}] ${vax.name} (${formatDateShort(vax.status === 'completed' && vax.completedDate ? vax.completedDate : vax.scheduledDate)})`,
      margin + 2,
      y
    );
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text(
      `Method: ${vax.method}   |   Cost: ${vax.costKes > 0 ? formatKes(vax.costKes) : 'Not recorded'}`,
      margin + 4,
      y
    );
    y += 8;
  }
  y += 4;

  // Section 6: All Recorded Costs
  drawSectionHeading('6. FULL COST LIST');
  const sortedExpenses = [...expenses].sort((a, b) => b.date.localeCompare(a.date));
  if (sortedExpenses.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.text('No expenses recorded yet.', margin + 2, y);
  } else {
    for (const exp of sortedExpenses) {
      const qtyPart = exp.quantityLabel ? ` (${exp.quantityLabel})` : '';
      const lineText = doc.splitTextToSize(`${exp.title}${qtyPart}`, contentWidth - 6);
      ensureSpace(9 + lineText.length * 5.5);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text(`${formatDateShort(exp.date)} · ${CATEGORY_LABELS[exp.category]}`, margin + 2, y);
      doc.text(
        exp.needsCostReview && exp.amountKes === 0 ? 'Price Needed' : formatKes(exp.amountKes),
        pageWidth - margin - 2,
        y,
        { align: 'right' }
      );
      y += 5.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.text(lineText, margin + 4, y);
      y += lineText.length * 5.2 + 3.5;
    }
  }

  doc.save(`KukuTrack_Farm_Report_${todayIsoDate()}.pdf`);
}
