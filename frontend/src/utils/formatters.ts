import { jsPDF } from 'jspdf';
import { RecurrenceFrequency, Transaction } from '../types';

const LOCALE_MAP: Record<string, string> = {
  INR: 'en-IN',
  USD: 'en-US',
  EUR: 'de-DE',
  GBP: 'en-GB',
};

export function formatCurrency(
  amount: number,
  currencySymbol: string = '₹',
  currencyCode: string = 'INR',
  options?: { minimumFractionDigits?: number; maximumFractionDigits?: number }
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const locale = LOCALE_MAP[currencyCode] || 'en-IN';
  const maxDigits = Math.min(20, Math.max(0, options?.maximumFractionDigits ?? 2));
  const minDigits = Math.min(maxDigits, Math.max(0, options?.minimumFractionDigits ?? 2));
  const absFormatted = Math.abs(safeAmount).toLocaleString(locale, {
    minimumFractionDigits: minDigits,
    maximumFractionDigits: maxDigits,
  });
  return `${safeAmount < 0 ? '-' : ''}${currencySymbol}${absFormatted}`;
}

export function formatCompactCurrency(
  amount: number,
  currencySymbol: string = '₹',
  currencyCode: string = 'INR'
): string {
  const locale = LOCALE_MAP[currencyCode] || 'en-IN';
  const abs = Math.abs(amount);
  if (abs >= 100000 && currencyCode === 'INR') {
    return `${amount < 0 ? '-' : ''}${currencySymbol}${(abs / 100000).toFixed(1)}L`;
  }
  if (abs >= 1000) {
    return `${amount < 0 ? '-' : ''}${currencySymbol}${(abs / 1000).toFixed(1)}k`;
  }
  return `${amount < 0 ? '-' : ''}${currencySymbol}${abs.toLocaleString(locale, {
    maximumFractionDigits: 0,
  })}`;
}

export function getCurrentYearMonth(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getPreviousYearMonth(date: Date = new Date()): string {
  const prev = new Date(date.getFullYear(), date.getMonth() - 1, 1);
  return getCurrentYearMonth(prev);
}

export function getMonthLabel(yearMonth: string, style: 'short' | 'long' = 'short'): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m) return yearMonth;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: style, year: style === 'long' ? 'numeric' : undefined });
}

export function getMonthRangeLabel(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = date.getMonth();
  const firstDay = new Date(y, m, 1);
  const lastDay = new Date(y, m + 1, 0);
  const mShort = firstDay.toLocaleDateString('en-US', { month: 'short' });
  return `${mShort} 1 - ${mShort} ${lastDay.getDate()}, ${y}`;
}

export function getLastNMonthKeys(n: number, refDate: Date = new Date()): string[] {
  const keys: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(refDate.getFullYear(), refDate.getMonth() - i, 1);
    keys.push(getCurrentYearMonth(d));
  }
  return keys;
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return isoDate;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

export function computeNextDueDate(currentDateStr: string, frequency: RecurrenceFrequency): string {
  const parts = currentDateStr.split('-').map(Number);
  const base =
    parts.length === 3 ? new Date(parts[0], parts[1] - 1, parts[2]) : new Date();

  switch (frequency) {
    case 'weekly':
      base.setDate(base.getDate() + 7);
      break;
    case 'monthly':
      base.setMonth(base.getMonth() + 1);
      break;
    case 'quarterly':
      base.setMonth(base.getMonth() + 3);
      break;
    case 'yearly':
      base.setFullYear(base.getFullYear() + 1);
      break;
  }
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function exportTransactionsToCSV(
  transactions: Transaction[],
  currencyCode: string,
  filenameSuffix: string = 'Export'
): boolean {
  if (transactions.length === 0) return false;

  const headers = [
    'ID',
    'Date',
    'Time',
    'Title',
    'Category',
    'Type',
    `Amount (${currencyCode})`,
    'Account',
    'Status',
    'Notes',
  ];

  const escapeCsv = (val: string | number | undefined) => {
    const str = String(val ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = transactions.map((t) => [
    escapeCsv(t.id),
    escapeCsv(t.date),
    escapeCsv(t.time || ''),
    escapeCsv(t.title),
    escapeCsv(t.category),
    escapeCsv(t.type),
    t.amount.toFixed(2),
    escapeCsv(t.account),
    escapeCsv(t.status),
    escapeCsv(t.notes || ''),
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `SpendWise_${filenameSuffix}_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}

export interface MonthlyReportData {
  userName: string;
  periodLabel: string;
  currencyCode: string;
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
  savingsRate: number;
  categoryBreakdown: { category: string; amount: number; percentage: number }[];
  topTransactions: Transaction[];
}

export function generateMonthlyReportPDF(report: MonthlyReportData): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pdfCurrency = report.currencyCode + ' ';

  const fmtPdfAmount = (amt: number) => {
    const locale = LOCALE_MAP[report.currencyCode] || 'en-IN';
    return `${amt < 0 ? '-' : ''}${pdfCurrency}${Math.abs(amt).toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  // Header Banner
  doc.setFillColor(53, 37, 205); // #3525cd
  doc.rect(0, 0, pageWidth, 95, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('SpendWise Financial Report', 40, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(`Account Holder: ${report.userName}   |   Reporting Period: ${report.periodLabel}`, 40, 65);
  doc.setFontSize(9);
  doc.text(`Generated on ${new Date().toLocaleDateString('en-US', { dateStyle: 'medium' })}`, 40, 81);

  // Summary Metrics Cards
  let y = 125;
  doc.setTextColor(26, 26, 46);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Executive Summary', 40, y);
  y += 16;

  const boxW = (pageWidth - 100) / 4;
  const cards = [
    { label: 'TOTAL INCOME', val: fmtPdfAmount(report.totalIncome), color: [22, 163, 74] },
    { label: 'TOTAL EXPENSES', val: fmtPdfAmount(report.totalExpenses), color: [220, 69, 103] },
    { label: 'NET CASH FLOW', val: fmtPdfAmount(report.netCashFlow), color: [53, 37, 205] },
    { label: 'SAVINGS RATE', val: `${report.savingsRate}%`, color: [113, 42, 226] },
  ];

  cards.forEach((c, idx) => {
    const x = 40 + idx * (boxW + 7);
    doc.setFillColor(245, 242, 255);
    doc.roundedRect(x, y, boxW, 56, 6, 6, 'F');
    doc.setFontSize(8);
    doc.setTextColor(119, 117, 135);
    doc.setFont('helvetica', 'bold');
    doc.text(c.label, x + 10, y + 18);
    doc.setFontSize(11);
    doc.setTextColor(c.color[0], c.color[1], c.color[2]);
    doc.text(c.val, x + 10, y + 40);
  });

  y += 84;

  // Category Breakdown with Bar Chart
  doc.setTextColor(26, 26, 46);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Category-Wise Spending Breakdown', 40, y);
  y += 18;

  if (report.categoryBreakdown.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(119, 117, 135);
    doc.text('No expense transactions recorded in this reporting period.', 40, y);
    y += 24;
  } else {
    const maxBarWidth = 220;
    const maxVal = Math.max(...report.categoryBreakdown.map((c) => c.amount), 1);

    report.categoryBreakdown.slice(0, 8).forEach((cat) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(26, 26, 46);
      doc.text(cat.category, 40, y + 10);

      // Bar background
      doc.setFillColor(232, 229, 255);
      doc.roundedRect(175, y, maxBarWidth, 12, 4, 4, 'F');

      // Bar fill
      const fillW = Math.max(6, (cat.amount / maxVal) * maxBarWidth);
      doc.setFillColor(79, 70, 229);
      doc.roundedRect(175, y, fillW, 12, 4, 4, 'F');

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(70, 69, 85);
      doc.text(`${cat.percentage}%  (${fmtPdfAmount(cat.amount)})`, 408, y + 10);
      y += 24;
    });
  }

  y += 16;

  // Ledger Transactions Table
  if (y < 680) {
    doc.setTextColor(26, 26, 46);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('Recent Transactions in Period', 40, y);
    y += 16;

    doc.setFillColor(239, 236, 255);
    doc.rect(40, y, pageWidth - 80, 22, 'F');
    doc.setFontSize(9);
    doc.setTextColor(70, 69, 85);
    doc.text('DATE', 48, y + 14);
    doc.text('MERCHANT / TITLE', 118, y + 14);
    doc.text('CATEGORY', 295, y + 14);
    doc.text('ACCOUNT', 395, y + 14);
    doc.text('AMOUNT', pageWidth - 48, y + 14, { align: 'right' });
    y += 26;

    if (report.topTransactions.length === 0) {
      doc.setFont('helvetica', 'normal');
      doc.text('No transactions recorded.', 48, y + 8);
    } else {
      report.topTransactions.slice(0, 14).forEach((t) => {
        if (y > 770) return;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(70, 69, 85);
        doc.text(t.date, 48, y + 10);
        doc.setTextColor(26, 26, 46);
        doc.text(t.title.slice(0, 28), 118, y + 10);
        doc.setTextColor(70, 69, 85);
        doc.text(t.category.slice(0, 16), 295, y + 10);
        doc.text(t.account.slice(0, 15), 395, y + 10);

        if (t.type === 'income') {
          doc.setTextColor(22, 163, 74);
        } else {
          doc.setTextColor(220, 69, 103);
        }
        const prefix = t.type === 'income' ? '+' : '-';
        doc.text(`${prefix}${fmtPdfAmount(t.amount)}`, pageWidth - 48, y + 10, { align: 'right' });

        doc.setDrawColor(239, 236, 255);
        doc.line(40, y + 16, pageWidth - 40, y + 16);
        y += 21;
      });
    }
  }

  doc.save(`SpendWise_Report_${report.periodLabel.replace(/\s+/g, '_')}.pdf`);
}
