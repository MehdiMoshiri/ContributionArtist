import { renderText } from "./font.ts";

export interface Day {
  /** ISO date, YYYY-MM-DD */
  date: string;
  /** 0 = Sunday ... 6 = Saturday, the row in the contribution graph */
  weekday: number;
  /** Column in the contribution graph */
  week: number;
  heavy: boolean;
}

export interface Range {
  min: number;
  max: number;
}

export interface Plan {
  text: string;
  year: number;
  /** Contributions on heavy days */
  heavy: Range;
  /** Contributions on light days */
  light: Range;
  days: Day[];
  weeks: number;
}

export const DEFAULT_PEAK = 12;

const DAY_MS = 86_400_000;

/**
 * Builds the plan for a whole year. The result depends only on the arguments:
 * it is never adjusted to what happened later, so a missed day cannot shift the letters.
 */
export function createPlan(text: string, year: number, peak: number = DEFAULT_PEAK): Plan {
  const word = text.trim().toUpperCase();
  if (!word) throw new Error("Text must not be empty.");
  if (!Number.isInteger(year) || year < 2008 || year > 9999) {
    throw new Error("Year must be a whole number, 2008 or later.");
  }
  if (!Number.isInteger(peak) || peak < 4) throw new Error("Peak must be a whole number, 4 or more.");

  // All arithmetic is in UTC so daylight saving never moves a date.
  const first = Date.UTC(year, 0, 1);
  const last = Date.UTC(year, 11, 31);
  const origin = first - new Date(first).getUTCDay() * DAY_MS; // Sunday of the first column
  const weeks = Math.floor((last - origin) / (7 * DAY_MS)) + 1;

  const rows = renderText(word);
  const width = rows[0]!.length;
  // The first and last columns can be partial weeks, so the text stays inside them.
  const available = weeks - 2;
  if (width > available) {
    throw new Error(`"${word}" is ${width} columns wide; only ${available} fit in ${year}.`);
  }
  const left = 1 + Math.floor((available - width) / 2);

  const days: Day[] = [];
  for (let time = first; time <= last; time += DAY_MS) {
    const index = Math.round((time - origin) / DAY_MS);
    const week = Math.floor(index / 7);
    const weekday = index % 7;
    // Text rows 0-4 map to Monday-Friday.
    const heavy = rows[weekday - 1]?.[week - left] === "#";
    days.push({ date: new Date(time).toISOString().slice(0, 10), weekday, week, heavy });
  }

  return {
    text: word,
    year,
    // The top quarter of the peak is "heavy", the bottom quarter is "light".
    heavy: { min: Math.floor((peak * 3) / 4) + 1, max: peak },
    light: { min: 0, max: Math.floor(peak / 4) },
    days,
    weeks,
  };
}
