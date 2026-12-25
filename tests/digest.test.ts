import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { digest } from "../lib/digest";

test("evening lists only unfinished habits", () => {
  const habit = (id: string) => ({ id, title: id, days: [0, 1, 2, 3, 4, 5, 6], start: "2027-01-01", deleted_at: null });
  const data = { habits: [habit("Read"), habit("Gym")], done: [{ habit_id: "Read", date: "2027-01-05", completed: true }], events: [], values: [] as Record<string, any>[] };
  assert.equal(digest("evening", "2027-01-05", data), "1 left: Gym");
  assert.equal(digest("evening", "2027-01-05", { ...data, values: [{ key: "rest:2027-01-05", value: "1", deleted_at: null }] }), null);
  assert.equal(digest("morning", "2027-01-05", data), "2 habits today");
});
