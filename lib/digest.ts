import { day, scheduled, occurs } from "./db";
type Rows = Record<string, any>[];
// Returns the notification text, or null when there is nothing worth sending.
export function digest(kind: "morning" | "evening", today: string, data: { habits: Rows; done: Rows; events: Rows; values: Rows }) {
  const date = new Date(today + "T00:00");
  const habits = data.habits.filter(h => scheduled(h as any, date));
  const open = habits.filter(h => !data.done.some(d => d.habit_id === h.id && d.date === day(date) && d.completed));
  if (kind === "evening") {
    const resting = data.values.some(v => !v.deleted_at && v.key === "rest:" + today && v.value === "1");
    return resting || !open.length ? null : `${open.length} left: ${open.map(h => h.title).join(", ")}`.slice(0, 300);
  }
  const events = data.events.filter(e => occurs(e as any, date)).map(e => `${e.time || "All day"} ${e.title}`);
  return [`${habits.length} habits today`, ...events].join(" · ").slice(0, 300);
}
