import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { meta } from "../lib/db";
import { streaks } from "../lib/streak";

test("rest days and unscheduled days keep a streak", () => {
  const h = { ...meta(), title: "x", icon: "x", color: "#000", days: [0, 1, 2, 3, 4, 6], start: "2027-01-03" }; // no Fridays
  const done = new Set(["03", "04", "05", "07", "09"].map(d => `${h.id}|2027-01-${d}`));
  const today = new Date(2027, 0, 10);
  assert.deepEqual(streaks(h, done, new Set(["2027-01-06"]), today), { current: 5, best: 5 });
  assert.deepEqual(streaks(h, done, new Set(), today), { current: 2, best: 3 });
});
