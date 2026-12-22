import { test } from "node:test";
import assert from "node:assert/strict";
import { EVERY, isDue } from "../due.js";

const NOW = Date.parse("2026-12-23T07:15:00Z");
const ago = (hours) => new Date(NOW - hours * 60 * 60 * 1000).toISOString();

test("does what was never done", () => {
  for (const part of Object.keys(EVERY)) assert.equal(isDue(undefined, EVERY[part], NOW), true, part);
});

test("checks the menu every run", () => {
  assert.equal(isDue(ago(0.1), EVERY.menu, NOW), true);
});

test("reads the news once a day, even when the daily run starts a bit earlier than yesterday", () => {
  assert.equal(isDue(ago(23), EVERY.news, NOW), true);
  assert.equal(isDue(ago(12), EVERY.news, NOW), false);
});

test("leaves schedules for a week, the secretariat for a month, clubs for 3 months & staff for 6", () => {
  const days = (n) => ago(n * 24);
  assert.equal(isDue(days(6), EVERY.schedules, NOW), false);
  assert.equal(isDue(days(7), EVERY.schedules, NOW), true);
  assert.equal(isDue(days(6), EVERY.graduation, NOW), false);
  assert.equal(isDue(days(29), EVERY.secretariat, NOW), false);
  assert.equal(isDue(days(30), EVERY.secretariat, NOW), true);
  assert.equal(isDue(days(89), EVERY.clubs, NOW), false);
  assert.equal(isDue(days(90), EVERY.clubs, NOW), true);
  assert.equal(isDue(days(179), EVERY.staff, NOW), false);
  assert.equal(isDue(days(180), EVERY.staff, NOW), true);
});
