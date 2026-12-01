import { createPlan, DEFAULT_PEAK, type Day, type Plan, type Range } from "../src/plan.ts";
import { MONTHS, renderCsv, renderIcs, renderMarkdown, WEEKDAYS } from "../src/render.ts";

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

const range = ({ min, max }: Range): string => `${min}-${max}`;

/** The viewer's local date as YYYY-MM-DD. */
function localToday(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function describe(plan: Plan, day: Day): string {
  const target = day.heavy ? plan.heavy : plan.light;
  return `${WEEKDAYS[day.weekday]} ${day.date}: ${day.heavy ? "heavy" : "light"}, ${range(target)} contributions`;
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
  for (const day of plan.days) {
    if (day.date.endsWith("-01")) {
      const month = MONTHS[Number(day.date.slice(5, 7)) - 1]!.slice(0, 3);
      cells.push(place(create("span", "axis", month), day.week + 2, 1));
    }
    const cell = create("span", day.heavy ? "cell heavy" : "cell");
    cell.title = describe(plan, day);
    cells.push(place(cell, day.week + 2, day.weekday + 2));
  }
  graph.replaceChildren(...cells);
}

function renderMonths(plan: Plan, today: string): void {
  const months = MONTHS.map((name, index) => {
    const prefix = `${plan.year}-${String(index + 1).padStart(2, "0")}-`;
    const days = plan.days.filter((day) => day.date.startsWith(prefix));
    const heavy = days.filter((day) => day.heavy).length;

    const grid = create("div", "month-grid");
    grid.append(...WEEKDAYS.map((weekday) => create("span", "axis", weekday.slice(0, 2))));
    days.forEach((day, position) => {
      const classes = ["date", day.heavy ? "heavy" : "", day.date === today ? "today" : ""];
      const cell = create("span", classes.filter(Boolean).join(" "), String(position + 1));
      cell.title = describe(plan, day);
      if (position === 0) cell.style.gridColumnStart = String(day.weekday + 1);
      grid.append(cell);
    });

    const article = create("article", "month");
    article.append(
      create("h3", "", `${name} ${plan.year}`),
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

  byId("summary").textContent =
    `${heavy.length} heavy days (${range(plan.heavy)} contributions) and ` +
    `${plan.days.length - heavy.length} light days (${range(plan.light)}). ` +
    `First heavy day: ${heavy[0]?.date ?? "none"}.`;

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
  const error = byId("error");

  try {
    plan = createPlan(text, Number(year), Number(peak));
    render(plan);
    error.hidden = true;
    byId("result").hidden = false;
    // Keep the choices in the address, so the page can be bookmarked.
    history.replaceState(null, "", `?${new URLSearchParams({ text: plan.text, year, peak })}`);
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
  link.download = `${plan.year}-${plan.text.toLowerCase().replaceAll(" ", "-")}-${format.name}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 0);
}

const params = new URLSearchParams(location.search);
input("text").value = params.get("text") ?? input("text").value;
input("year").value = params.get("year") ?? String(new Date().getFullYear() + 1);
input("peak").value = params.get("peak") ?? String(DEFAULT_PEAK);

form.addEventListener("input", update);
form.addEventListener("submit", (event) => event.preventDefault());
for (const button of document.querySelectorAll<HTMLButtonElement>("[data-download]")) {
  button.addEventListener("click", () => download(button.dataset.download!));
}
update();
