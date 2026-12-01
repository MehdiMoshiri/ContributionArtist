import type { Day, Plan, Range } from "./plan.ts";

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const range = ({ min, max }: Range): string => `${min}-${max}`;
const dayOfMonth = (day: Day): number => Number(day.date.slice(8));

/** The graph as text: one line per weekday, one character per week. */
export function renderPreview(plan: Plan): string {
  const grid = Array.from({ length: 7 }, () => Array<string>(plan.weeks).fill(" "));
  for (const day of plan.days) grid[day.weekday]![day.week] = day.heavy ? "█" : "·";
  return grid.map((row) => row.join("").trimEnd()).join("\n");
}

function renderMonth(plan: Plan, month: number): string {
  const prefix = `${plan.year}-${String(month + 1).padStart(2, "0")}-`;
  const days = plan.days.filter((day) => day.date.startsWith(prefix));
  const heavy = days.filter((day) => day.heavy);

  const rows: string[][] = [];
  for (const day of days) {
    if (rows.length === 0 || day.weekday === 0) rows.push(Array<string>(7).fill(""));
    rows.at(-1)![day.weekday] = day.heavy ? `🟩 **${dayOfMonth(day)}**` : String(dayOfMonth(day));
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
  return [
    `# ${plan.text} - ${plan.year} contribution plan`,
    "",
    "**This plan is fixed.** If you miss a day, leave it and carry on with the next date as written.",
    "Never move a heavy day: that would break the letters.",
    "",
    "| Day type | Contributions | Days |",
    "| --- | --- | --- |",
    `| 🟩 Heavy | ${range(plan.heavy)} | ${heavyCount} |`,
    `| Light (all other days) | ${range(plan.light)} | ${plan.days.length - heavyCount} |`,
    "",
    "## Target picture",
    "",
    "```text",
    renderPreview(plan),
    "```",
    "",
    Array.from({ length: 12 }, (_, month) => renderMonth(plan, month)).join("\n\n"),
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
  const slug = plan.text.replaceAll(" ", "-").toLowerCase();

  const events = plan.days
    .filter((day) => day.heavy)
    .flatMap((day) => {
      const start = new Date(`${day.date}T00:00:00Z`);
      const end = new Date(start.getTime() + 86_400_000);
      const title = `Heavy GitHub day: ${range(plan.heavy)} contributions`;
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
