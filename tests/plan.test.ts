import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { renderText } from "../src/font.ts";
import { createPlan } from "../src/plan.ts";
import { renderCsv, renderIcs, renderMarkdown } from "../src/render.ts";

const plan = createPlan("innovate", 2027);
const heavy = plan.days.filter((day) => day.heavy);

test("INNOVATE 2027 covers every date once and lands on the expected cells", () => {
  assert.equal(plan.days.length, 365);
  assert.equal(new Set(plan.days.map((day) => day.date)).size, 365);
  assert.equal(plan.weeks, 53);
  assert.equal(heavy.length, 99);
  assert.equal(heavy[0]?.date, "2027-01-18");
  assert.equal(heavy.at(-1)?.date, "2027-12-10");
});

test("heavy days are weekdays that match their real calendar weekday", () => {
  for (const day of plan.days) {
    assert.equal(day.weekday, new Date(`${day.date}T00:00:00Z`).getUTCDay());
  }
  assert.ok(heavy.every((day) => day.weekday >= 1 && day.weekday <= 5));
});

test("heavy and light ranges never overlap", () => {
  for (const peak of [4, 5, 7, 12, 30]) {
    const { heavy, light } = createPlan("HI", 2027, peak);
    assert.ok(light.max < heavy.min && heavy.min <= heavy.max, `peak ${peak}`);
  }
  assert.deepEqual(plan.heavy, { min: 10, max: 12 });
  assert.deepEqual(plan.light, { min: 0, max: 3 });
});

test("works in leap years and years with an extra column", () => {
  assert.equal(createPlan("HI", 2028).days.length, 366);
  assert.equal(createPlan("HI", 2028).weeks, 54);
});

test("rejects input it cannot draw", () => {
  assert.throws(() => createPlan("INNOVATES", 2027), /fit/);
  assert.throws(() => createPlan("HI!", 2027), /Unsupported/);
  assert.throws(() => createPlan("  ", 2027), /empty/);
  assert.throws(() => createPlan("HI", 2027, 3), /Peak/);
});

test("every glyph has the same width in all five rows", () => {
  for (const char of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ") {
    const rows = renderText(char);
    assert.equal(rows.length, 5);
    assert.ok(rows.every((row) => row.length === (char === " " ? 3 : 5)), char);
    assert.ok(rows.every((row) => /^[#.]+$/.test(row)), char);
  }
});

test("exports list every date and every heavy day", () => {
  assert.equal(renderCsv(plan).trim().split("\n").length, 366);
  assert.equal(renderIcs(plan).match(/BEGIN:VEVENT/g)?.length, 99);
  assert.equal(renderMarkdown(plan).match(/🟩 \*\*/g)?.length, 99);
});

test("the command refuses to overwrite an existing plan", () => {
  const out = mkdtempSync(join(tmpdir(), "gca-"));
  try {
    const run = () =>
      spawnSync(process.execPath, [resolve("src/cli.ts"), "--text", "HI", "--year", "2027", "--out", out], {
        encoding: "utf8",
      });
    assert.equal(run().status, 0);

    const file = join(out, "2027-hi", "README.md");
    writeFileSync(file, "my notes");
    const second = run();
    assert.equal(second.status, 1);
    assert.match(second.stderr, /already exists/);
    assert.equal(readFileSync(file, "utf8"), "my notes");
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
