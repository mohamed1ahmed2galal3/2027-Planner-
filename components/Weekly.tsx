"use client";
import { useCurrency } from "../lib/currency";
import { useLiveQuery } from "dexie-react-hooks";
import { db, day, shift, scheduled } from "../lib/db";
export default function Weekly() {
  const start = shift(new Date(), -new Date().getDay()), key = day(start), next = day(shift(start, 7));
  const data = useLiveQuery(async () => ({ habits: await db.habits.toArray(), done: await db.done.toArray(), journal: await db.journal.toArray(), txs: await db.txs.toArray(), focus: (await db.kv.get("focus:" + next))?.value ?? "" }), [next]);
  const currency = useCurrency();
  if (!data) return null;
  let planned = 0, completed = 0; const per: Record<string, number> = {};
  for (let d = start; day(d) <= day(); d = shift(d, 1)) for (const h of data.habits.filter(h => scheduled(h, d))) {
    planned++;
    if (data.done.some(x => x.habit_id === h.id && x.date === day(d) && x.completed)) { completed++; per[h.title] = (per[h.title] ?? 0) + 1; }
  }
  const spent = data.txs.filter(t => !t.deleted_at && t.kind === "expense" && t.date >= key && t.date <= day()).reduce((n, t) => n + t.piasters, 0) / 100;
  return <section className="panel chart"><h2>📅 This week</h2>
    <p>✅ {planned ? Math.round(completed / planned * 100) : 0}% of habits · 🏆 {Object.entries(per).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "no best habit yet"} · 📔 {data.journal.filter(j => j.date >= key && j.content.trim()).length} journal days · 💸 {spent.toLocaleString("en")} {currency}</p>
    <label>🎯 Focus goals for next week<textarea dir="auto" key={next} defaultValue={data.focus} placeholder="One or two goals" onChange={e => db.kv.put({ key: "focus:" + next, value: e.target.value })} /></label></section>;
}
