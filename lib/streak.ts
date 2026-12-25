import { day, shift, type Habit } from "./db";
// Unscheduled days and rest days never break a streak; today stays open until it ends.
export function streaks(h: Habit, done: Set<string>, rest: Set<string>, today = new Date()) {
  let run = 0, best = 0;
  for (let d = new Date(h.start + "T00:00"); day(d) <= day(today); d = shift(d, 1)) {
    const key = day(d);
    if (!h.days.includes(d.getDay())) continue;
    if (done.has(`${h.id}|${key}`)) best = Math.max(best, ++run);
    else if (!rest.has(key) && key !== day(today)) run = 0;
  }
  return { current: run, best };
}
