import { SYMBOLS } from "../src/font.ts";
import { createPlan, DEFAULT_PEAK, planSlug, type Day, type Plan, type Shade } from "../src/plan.ts";
import {
  formatRange, MONTHS, plannedMonths, renderCsv, renderIcs, renderMarkdown, WEEKDAYS,
} from "../src/render.ts";

function byId(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element;
}

function create(tag: string, className = "", text = ""): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

const form = byId("form") as HTMLFormElement;
const input = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
const select = (name: string) => form.elements.namedItem(name) as HTMLSelectElement;

/** The viewer's local date as YYYY-MM-DD. */
function localToday(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function describe(plan: Plan, day: Day): string {
  const target = day.heavy ? plan.heavy : plan.light;
  return `${WEEKDAYS[day.weekday]} ${day.date}: ${day.heavy ? "heavy" : "light"}, ${formatRange(target)} contributions`;
}

/** Colour class of a planned day. A mixed background is shown as a fixed speckle of both shades. */
function colour(plan: Plan, day: Day): string {
  if (day.heavy) return "heavy";
  if (plan.shade !== "mixed") return plan.shade;
  return (day.week * 5 + day.weekday * 3) % 7 < 3 ? "green" : "white";
}

function renderGraph(plan: Plan): void {
  const graph = byId("graph");
  graph.setAttribute("aria-label", `Contribution graph for ${plan.year} spelling ${plan.text}`);
  graph.style.gridTemplateColumns = `2.2rem repeat(${plan.weeks}, var(--cell))`;

  const place = (element: HTMLElement, column: number, row: number) => {
    element.style.gridColumn = String(column);
    element.style.gridRow = String(row);
    return element;
  };

  const cells: HTMLElement[] = [1, 3, 5].map((weekday) =>
    place(create("span", "axis", WEEKDAYS[weekday]), 1, weekday + 2),
  );
  const planned = new Map(plan.days.map((day) => [day.date, day]));
  const first = Date.UTC(plan.year, 0, 1);
  const offset = new Date(first).getUTCDay();
  for (let time = first, index = offset; time <= Date.UTC(plan.year, 11, 31); time += 86_400_000, index++) {
    const date = new Date(time).toISOString().slice(0, 10);
    const column = Math.floor(index / 7) + 2;
    if (date.endsWith("-01")) {
      const month = MONTHS[Number(date.slice(5, 7)) - 1]!.slice(0, 3);
      cells.push(place(create("span", "axis", month), column, 1));
    }
    const day = planned.get(date);
    const cell = create("span", `cell ${day ? colour(plan, day) : "unplanned"}`);
    cell.title = day ? describe(plan, day) : `${date}: not part of the plan`;
    cells.push(place(cell, column, (index % 7) + 2));
  }
  graph.replaceChildren(...cells);
}

function renderMonths(plan: Plan, today: string): void {
  const planned = new Map(plan.days.map((day) => [day.date, day]));
  const months = plannedMonths(plan).map((month) => {
    const prefix = `${plan.year}-${String(month + 1).padStart(2, "0")}-`;
    const length = new Date(Date.UTC(plan.year, month + 1, 0)).getUTCDate();
    const heavy = plan.days.filter((day) => day.heavy && day.date.startsWith(prefix)).length;

    const grid = create("div", "month-grid");
    grid.append(...WEEKDAYS.map((weekday) => create("span", "axis", weekday.slice(0, 2))));
    for (let number = 1; number <= length; number++) {
      const date = prefix + String(number).padStart(2, "0");
      const day = planned.get(date);
      const classes = ["date", day ? colour(plan, day) : "unplanned", date === today ? "today" : ""];
      const cell = create("span", classes.filter(Boolean).join(" "), String(number));
      cell.title = day ? describe(plan, day) : `${date}: not part of the plan`;
      if (number === 1) cell.style.gridColumnStart = String(new Date(`${date}T00:00:00Z`).getUTCDay() + 1);
      grid.append(cell);
    }

    const article = create("article", "month");
    article.append(
      create("h3", "", `${MONTHS[month]} ${plan.year}`),
      create("p", "note", heavy === 1 ? "1 heavy day" : `${heavy} heavy days`),
      grid,
    );
    return article;
  });
  byId("months").replaceChildren(...months);
}

function render(plan: Plan): void {
  const today = localToday();
  const heavy = plan.days.filter((day) => day.heavy);
  const light = plan.days.length - heavy.length;
  const minimum = heavy.length * plan.heavy.min + light * plan.light.min;

  byId("summary").textContent =
    `${heavy.length} heavy days (${formatRange(plan.heavy)} contributions) and ` +
    `${light} light days (${formatRange(plan.light)}). ` +
    `First heavy day: ${heavy[0]?.date ?? "none"}. At least ${minimum} contributions in total.` +
    (plan.negative ? " A negative picture needs heavy work on most days, weekends included." : "");

  const current = plan.days.find((day) => day.date === today);
  byId("today").hidden = !current;
  if (current) byId("today").textContent = `Today - ${describe(plan, current)}`;

  renderGraph(plan);
  renderMonths(plan, today);
}

let plan: Plan | undefined;

function update(): void {
  const text = input("text").value;
  const year = input("year").value;
  const peak = input("peak").value;
  const month = select("month").value;
  const shade = select("shade").value;
  const negative = input("negative").checked;
  const error = byId("error");

  try {
    plan = createPlan(text, Number(year), {
      peak: Number(peak),
      shade: shade as Shade,
      negative,
      month: month ? Number(month) : null,
    });
    render(plan);
    error.hidden = true;
    byId("result").hidden = false;
    // Keep the choices in the address, so the page can be bookmarked.
    const params = new URLSearchParams({ text: plan.text, year, peak });
    if (month) params.set("month", month);
    if (shade !== "mixed") params.set("shade", shade);
    if (negative) params.set("negative", "1");
    history.replaceState(null, "", `?${params}`);
  } catch (problem) {
    plan = undefined;
    byId("result").hidden = true;
    error.textContent = problem instanceof Error ? problem.message : String(problem);
    error.hidden = false;
  }
}

function download(kind: string): void {
  if (!plan) return;
  const formats = {
    ics: { name: "calendar.ics", type: "text/calendar", content: renderIcs },
    csv: { name: "schedule.csv", type: "text/csv", content: renderCsv },
    md: { name: "plan.md", type: "text/markdown", content: renderMarkdown },
  };
  const format = formats[kind as keyof typeof formats];
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([format.content(plan)], { type: format.type }));
  link.download = `${plan.year}-${planSlug(plan)}-${format.name}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 0);
}

select("month").append(...MONTHS.map((name, index) => new Option(name, String(index + 1))));

for (const symbol of SYMBOLS) {
  const button = create("button", "", symbol) as HTMLButtonElement;
  button.type = "button";
  button.addEventListener("click", () => {
    // One month holds one character, so a symbol replaces it; otherwise it is added to the word.
    input("text").value = select("month").value ? symbol : input("text").value + symbol;
    update();
  });
  form.querySelector(".symbols")!.append(button);
}

const params = new URLSearchParams(location.search);
input("text").value = params.get("text") ?? input("text").value;
input("year").value = params.get("year") ?? String(new Date().getFullYear() + 1);
input("peak").value = params.get("peak") ?? String(DEFAULT_PEAK);
select("month").value = params.get("month") ?? "";
select("shade").value = params.get("shade") ?? "mixed";
input("negative").checked = params.get("negative") === "1";

form.addEventListener("input", update);
form.addEventListener("submit", (event) => event.preventDefault());
for (const button of document.querySelectorAll<HTMLButtonElement>("[data-download]")) {
  button.addEventListener("click", () => download(button.dataset.download!));
}
update();
