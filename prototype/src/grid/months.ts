import type { PhotoList } from '@/data/library';

export type Month = { year: number; month: number; count: number; day: number; start: number };

/** Months that have photos, newest first, straight from the Day list. */
export function monthsOf(list: PhotoList) {
  const months: Month[] = [];
  list.days.forEach(({ date, count, start }, day) => {
    if (date === null) return;
    const d = new Date(date);
    const last = months.at(-1);
    if (last && last.year === d.getUTCFullYear() && last.month === d.getUTCMonth()) last.count += count;
    else months.push({ year: d.getUTCFullYear(), month: d.getUTCMonth(), count, day, start });
  });
  return months;
}
