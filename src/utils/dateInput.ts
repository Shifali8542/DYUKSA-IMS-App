/**
 * Forgiving date parsing for label dates (typed by hand or read by OCR).
 * Accepts YYYY-MM-DD, YYYY/MM/DD, DD/MM/YYYY, DD-MM-YYYY, DD.MM.YY, "16 Oct 2023", "Oct 16, 2023",
 * and month-year labels ("10/2029", "Oct 2029"). Slash/dash dates with the year last are read day-first (India),
 * unless the second number can only be a day (e.g. 10/25/2024). Returns YYYY-MM-DD, or null if unreadable.
 */
export type MonthYearRule = 'start' | 'end';   // month-year only → first or last day of that month

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const pad = (n: number) => String(n).padStart(2, '0');
const fullYear = (y: number) => (y < 100 ? 2000 + y : y);

function build(y: number, m: number, d: number): string | null {
  if (y < 1900 || y > 2200 || m < 1 || m > 12 || d < 1) return null;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return d <= last ? `${y}-${pad(m)}-${pad(d)}` : null;
}

function monthYear(y: number, m: number, rule: MonthYearRule): string | null {
  if (m < 1 || m > 12) return null;
  return build(fullYear(y), m, rule === 'start' ? 1 : new Date(Date.UTC(fullYear(y), m, 0)).getUTCDate());
}

export function normalizeDate(input: string | null | undefined, monthYearRule: MonthYearRule = 'start'): string | null {
  const s = (input ?? '').trim().toLowerCase().replace(/,/g, ' ').replace(/\s+/g, ' ');
  if (!s) return null;
  let m: RegExpMatchArray | null;

  // YYYY-MM-DD / YYYY/MM/DD / YYYY.MM.DD / YYYY MM DD
  if ((m = s.match(/^(\d{4})[-/. ](\d{1,2})[-/. ](\d{1,2})$/))) return build(+m[1], +m[2], +m[3]);
  // YYYYMMDD
  if ((m = s.match(/^(\d{4})(\d{2})(\d{2})$/))) return build(+m[1], +m[2], +m[3]);
  // DD/MM/YYYY (or MM/DD/YYYY when the second number is clearly a day)
  if ((m = s.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{2}|\d{4})$/))) {
    const a = +m[1], b = +m[2], y = fullYear(+m[3]);
    return a <= 12 && b > 12 ? build(y, a, b) : build(y, b, a);
  }
  // 16 oct 2023 / 16-oct-23
  if ((m = s.match(/^(\d{1,2})[-/. ]?([a-z]{3})[a-z]*[-/. ]?(\d{2}|\d{4})$/)) && MONTHS.includes(m[2])) {
    return build(fullYear(+m[3]), MONTHS.indexOf(m[2]) + 1, +m[1]);
  }
  // oct 16 2023
  if ((m = s.match(/^([a-z]{3})[a-z]*[-/. ](\d{1,2})[-/. ](\d{2}|\d{4})$/)) && MONTHS.includes(m[1])) {
    return build(fullYear(+m[3]), MONTHS.indexOf(m[1]) + 1, +m[2]);
  }
  // Month-year only: 10/2029, 10-29, oct 2029, 2029-10
  if ((m = s.match(/^(\d{1,2})[-/. ](\d{4}|\d{2})$/))) return monthYear(+m[2], +m[1], monthYearRule);
  if ((m = s.match(/^(\d{4})[-/. ](\d{1,2})$/))) return monthYear(+m[1], +m[2], monthYearRule);
  if ((m = s.match(/^([a-z]{3})[a-z]*[-/. ]?(\d{4}|\d{2})$/)) && MONTHS.includes(m[1])) {
    return monthYear(+m[2], MONTHS.indexOf(m[1]) + 1, monthYearRule);
  }
  return null;
}