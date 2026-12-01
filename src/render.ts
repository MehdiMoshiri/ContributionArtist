import { planSlug, type Day, type Plan, type Range } from "./plan.ts";

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const formatRange = ({ min, max }: Range): string => (min === max ? String(min) : `${min}-${max}`);

const dayOfMonth = (day: Day): number => Number(day.date.slice(8));

/** The months (0-11) that contain at least one planned day. */
export function plannedMonths(plan: Plan): number[] {
  return [...new Set(plan.days.map((day) => Number(day.date.slice(5, 7)) - 1))];
}

/** The graph as text: one line per weekday, one character per week. */
export function renderPreview(plan: Plan): string {
  const grid = Array.from({ length: 7 }, () => Array<string>(plan.weeks).fill(" "));
  for (const day of plan.days) grid[day.weekday]![day.week] = day.heavy ? "█" : "·";
  return grid.map((row) => row.join("").trimEnd()).join("\n");
}

function renderMonth(plan: Plan, month: number): string {
  const prefix = `${plan.year}-${String(month + 1).padStart(2, "0")}-`;
  const planned = new Map(plan.days.filter((day) => day.date.startsWith(prefix)).map((day) => [day.date, day]));
  const heavy = [...planned.values()].filter((day) => day.heavy);

  const length = new Date(Date.UTC(plan.year, month + 1, 0)).getUTCDate();
  const offset = new Date(Date.UTC(plan.year, month, 1)).getUTCDay();
  const rows: string[][] = [];
  for (let number = 1; number <= length; number++) {
    const weekday = (offset + number - 1) % 7;
    if (rows.length === 0 || weekday === 0) rows.push(Array<string>(7).fill(""));
    const day = planned.get(prefix + String(number).padStart(2, "0"));
    // Italic dates are outside the plan.
    rows.at(-1)![weekday] = !day ? `*${number}*` : day.heavy ? `🟩 **${number}**` : String(number);
  }

  const summary = heavy.length
    ? `Heavy days (${heavy.length}): ${heavy.map(dayOfMonth).join(", ")}`
    : "No heavy days this month. Every day is light.";

  return [
    `## ${MONTHS[month]} ${plan.year}`,
    "",
    summary,
    "",
    `| ${WEEKDAYS.join(" | ")} |`,
    `|${" :-: |".repeat(7)}`,
    ...rows.map((row) => `| ${row.join(" | ")} |`),
  ].join("\n");
}

export function renderMarkdown(plan: Plan): string {
  const heavyCount = plan.days.filter((day) => day.heavy).length;
  const title = plan.month === null ? String(plan.year) : `${MONTHS[plan.month - 1]} ${plan.year}`;
  const notes = [
    plan.negative ? "Negative picture: the letters are the light days, everything around them is heavy." : "",
    plan.shade === "white" ? "Light days stay empty (white squares)." : "",
    plan.shade === "green" ? "Every light day needs at least one contribution (light green squares)." : "",
    plan.month === null ? "" : "Only the weeks around this month are planned. Italic dates are outside the plan.",
  ].filter(Boolean);

  return [
    `# ${plan.text} - ${title} contribution plan`,
    "",
    "**This plan is fixed.** If you miss a day, leave it and carry on with the next date as written.",
    plan.negative
      ? "Never swap days around: that would break the letters."
      : "Never move a heavy day: that would break the letters.",
    "",
    ...(notes.length ? [...notes.map((note) => `- ${note}`), ""] : []),
    "| Day type | Contributions | Days |",
    "| --- | --- | --- |",
    `| 🟩 Heavy | ${formatRange(plan.heavy)} | ${heavyCount} |`,
    `| Light (${plan.negative ? "the letters" : "all other days"}) | ${formatRange(plan.light)} | ${plan.days.length - heavyCount} |`,
    "",
    "## Target picture",
    "",
    "```text",
    renderPreview(plan),
    "```",
    "",
    plannedMonths(plan).map((month) => renderMonth(plan, month)).join("\n\n"),
    "",
  ].join("\n");
}

export function renderCsv(plan: Plan): string {
  const lines = plan.days.map((day) => {
    const target = day.heavy ? plan.heavy : plan.light;
    return [day.date, WEEKDAYS[day.weekday], day.heavy ? "heavy" : "light", target.min, target.max].join(",");
  });
  return ["date,weekday,type,min,max", ...lines, ""].join("\n");
}

/** Calendar file with an all-day event and a 9:00 reminder on every heavy day. */
export function renderIcs(plan: Plan): string {
  const compact = (date: Date): string => date.toISOString().slice(0, 10).replaceAll("-", "");
  const slug = planSlug(plan);

  const events = plan.days
    .filter((day) => day.heavy)
    .flatMap((day) => {
      const start = new Date(`${day.date}T00:00:00Z`);
      const end = new Date(start.getTime() + 86_400_000);
      const title = `Heavy GitHub day: ${formatRange(plan.heavy)} contributions`;
      return [
        "BEGIN:VEVENT",
        `UID:${day.date}-${slug}@contribution-artist`,
        `DTSTAMP:${plan.year}0101T000000Z`,
        `DTSTART;VALUE=DATE:${compact(start)}`,
        `DTEND;VALUE=DATE:${compact(end)}`,
        `SUMMARY:${title}`,
        "TRANSP:TRANSPARENT",
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        `DESCRIPTION:${title}`,
        "TRIGGER:PT9H",
        "END:VALARM",
        "END:VEVENT",
      ];
    });

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ContributionArtist//EN",
    ...events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
