import { normalizeText, renderText } from "./font.ts";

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

/** How the light days should look: any mix, empty squares, or an even light green. */
export type Shade = "mixed" | "white" | "green";
export const SHADES: readonly Shade[] = ["mixed", "white", "green"];

export interface PlanOptions {
  /** Most contributions on a heavy day */
  peak?: number;
  shade?: Shade;
  /** Swap the days: heavy background, light letters */
  negative?: boolean;
  /** 1-12 draws a single character in that month; null uses the whole year */
  month?: number | null;
}

export interface Plan {
  text: string;
  year: number;
  shade: Shade;
  negative: boolean;
  month: number | null;
  /** Contributions on heavy days */
  heavy: Range;
  /** Contributions on light days */
  light: Range;
  /** Planned days only: the whole year, or the weeks around one month */
  days: Day[];
  /** Columns in the year's graph */
  weeks: number;
}

export const DEFAULT_PEAK = 12;

/** Columns reserved for the character of a one-month plan. */
const MONTH_COLUMNS = 5;
const DAY_MS = 86_400_000;

/**
 * Builds a plan. The result depends only on the arguments:
 * it is never adjusted to what happened later, so a missed day cannot shift the picture.
 */
export function createPlan(text: string, year: number, options: PlanOptions = {}): Plan {
  const { peak = DEFAULT_PEAK, shade = "mixed", negative = false, month = null } = options;
  const word = normalizeText(text);
  if (!word) throw new Error("Text must not be empty.");
  if (!Number.isInteger(year) || year < 2008 || year > 9999) {
    throw new Error("Year must be a whole number, 2008 or later.");
  }
  if (!Number.isInteger(peak) || peak < 4) throw new Error("Peak must be a whole number, 4 or more.");
  if (!SHADES.includes(shade)) throw new Error(`Shade must be one of: ${SHADES.join(", ")}.`);
  if (month !== null && (!Number.isInteger(month) || month < 1 || month > 12)) {
    throw new Error("Month must be a number from 1 to 12.");
  }

  // All arithmetic is in UTC so daylight saving never moves a date.
  const first = Date.UTC(year, 0, 1);
  const last = Date.UTC(year, 11, 31);
  const origin = first - new Date(first).getUTCDay() * DAY_MS; // Sunday of the first column
  const weekOf = (time: number) => Math.floor(Math.round((time - origin) / DAY_MS) / 7);
  const weeks = weekOf(last) + 1;

  const rows = renderText(word);
  const width = rows[0]!.length;

  let left: number;
  let fromWeek = 0;
  let toWeek = weeks - 1;
  if (month === null) {
    // The first and last columns can be partial weeks, so the text stays inside them.
    const available = weeks - 2;
    if (width > available) {
      throw new Error(`"${word}" is ${width} columns wide; only ${available} fit in ${year}.`);
    }
    left = 1 + Math.floor((available - width) / 2);
  } else {
    if ([...word].length !== 1) throw new Error("A single month fits exactly one letter or symbol.");
    // Five full weeks around the 15th, plus one frame week on each side.
    const middle = weekOf(Date.UTC(year, month - 1, 15));
    const block = Math.min(Math.max(middle - 2, 1), weeks - 1 - MONTH_COLUMNS);
    left = block + Math.floor((MONTH_COLUMNS - width) / 2);
    fromWeek = block - 1;
    toWeek = block + MONTH_COLUMNS;
  }

  const days: Day[] = [];
  for (let time = first; time <= last; time += DAY_MS) {
    const week = weekOf(time);
    if (week < fromWeek || week > toWeek) continue;
    const weekday = new Date(time).getUTCDay();
    // Text rows 0-4 map to Monday-Friday.
    const inLetter = rows[weekday - 1]?.[week - left] === "#";
    days.push({ date: new Date(time).toISOString().slice(0, 10), weekday, week, heavy: inLetter !== negative });
  }

  // The top quarter of the peak is "heavy", the bottom quarter is "light".
  const quarter = Math.floor(peak / 4);
  const light = {
    mixed: { min: 0, max: quarter },
    white: { min: 0, max: 0 },
    green: { min: 1, max: quarter },
  }[shade];

  return {
    text: word,
    year,
    shade,
    negative,
    month,
    heavy: { min: Math.floor((peak * 3) / 4) + 1, max: peak },
    light,
    days,
    weeks,
  };
}

const SYMBOL_NAMES: Record<string, string> = { "+": "plus", "!": "bang", "?": "question", "♥": "heart", "★": "star", "☺": "smile" };

/** A file-name safe name that tells different variants of a plan apart. */
export function planSlug(plan: Plan): string {
  const text = [...plan.text].map((char) => SYMBOL_NAMES[char] ?? char.toLowerCase()).join("").replaceAll(" ", "-");
  return [
    text,
    plan.month === null ? "" : `-m${String(plan.month).padStart(2, "0")}`,
    plan.negative ? "-negative" : "",
    plan.shade === "mixed" ? "" : `-${plan.shade}`,
  ].join("");
}
