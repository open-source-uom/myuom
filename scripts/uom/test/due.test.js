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

test("checks what hardly changes once a week", () => {
  const days = (n) => ago(n * 24);
  for (const part of ["schedules", "graduation", "secretariat", "clubs", "staff"]) {
    assert.equal(isDue(days(6), EVERY[part], NOW), false, part);
    assert.equal(isDue(days(7), EVERY[part], NOW), true, part);
  }
});
