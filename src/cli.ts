import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { createPlan, DEFAULT_PEAK } from "./plan.ts";
import { renderCsv, renderIcs, renderMarkdown, renderPreview } from "./render.ts";

const USAGE = `Usage: npm run plan -- --text <word> --year <year> [--peak <n>] [--out <dir>]

  --text   Word to draw (A-Z, 0-9, spaces)
  --year   Calendar year of the contribution graph
  --peak   Most contributions on a heavy day (default ${DEFAULT_PEAK})
  --out    Parent folder for the plan (default "plans")`;

function main(): void {
  const { values } = parseArgs({
    options: {
      text: { type: "string" },
      year: { type: "string" },
      peak: { type: "string" },
      out: { type: "string", default: "plans" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) return console.log(USAGE);
  if (!values.text || !values.year) throw new Error(`--text and --year are required.\n\n${USAGE}`);

  const plan = createPlan(values.text, Number(values.year), values.peak ? Number(values.peak) : DEFAULT_PEAK);
  const folder = join(values.out, `${plan.year}-${plan.text.toLowerCase().replaceAll(" ", "-")}`);

  // A plan in progress must never be replaced by accident.
  if (existsSync(folder)) {
    throw new Error(`${folder} already exists. Plans are fixed, so it was not changed.`);
  }
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, "README.md"), renderMarkdown(plan));
  writeFileSync(join(folder, "schedule.csv"), renderCsv(plan));
  writeFileSync(join(folder, "calendar.ics"), renderIcs(plan));

  console.log(renderPreview(plan));
  console.log(`\nPlan written to ${folder}`);
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
