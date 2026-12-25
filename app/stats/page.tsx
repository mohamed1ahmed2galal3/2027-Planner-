"use client";
import Questions from "../../components/Questions";
import { useCurrency } from "../../lib/currency";
import Weekly from "../../components/Weekly";
import Progress from "../../components/Progress";
import Bars from "../../components/Bars";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db, day, scheduled } from "../../lib/db";
export default function Stats() {
  const [month, setMonth] = useState(day().slice(0, 7));
  const data = useLiveQuery(async () => ({ habits: await db.habits.toArray(), done: await db.done.toArray(), journal: await db.journal.toArray(), txs: await db.txs.toArray(), goals: await db.goals.toArray(), kv: await db.kv.toArray() }), []);
  const currency = useCurrency();
  if (!data) return <main>Loading…</main>;
  const [y, m] = month.split("-").map(Number);
  let planned = 0, completed = 0; const per: Record<string, number> = {};
  for (let d = new Date(y, m - 1, 1); d.getMonth() === m - 1 && day(d) <= day(); d.setDate(d.getDate() + 1))
    for (const h of data.habits.filter(h => scheduled(h, d))) {
      planned++;
      if (data.done.some(x => x.habit_id === h.id && x.date === day(d) && x.completed)) { completed++; per[h.title] = (per[h.title] ?? 0) + 1; }
    }
  const money = (k: string) => (data.txs.filter(t => !t.deleted_at && t.kind === k && t.date.startsWith(month)).reduce((n, t) => n + t.piasters, 0) / 100).toLocaleString("en") + " " + currency;
  const goals = data.goals.filter(g => !g.deleted_at);
  const moods = data.kv.filter(x => x.key.startsWith("mood:" + month)).map(x => x.value);
  const sumOf = (k: string) => data.txs.filter(t => !t.deleted_at && t.kind === k && t.date.startsWith(month)).reduce((n, t) => n + t.piasters, 0) / 100;
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i);
    const l = data.habits.filter(h => scheduled(h, d)); const n = l.filter(h => data.done.some(x => x.habit_id === h.id && x.date === day(d) && x.completed)).length;
    const v = l.length ? Math.round(n / l.length * 100) : 0;
    return [d.toLocaleDateString("en", { weekday: "short" }), v, v + "%", "#55c99a"] as [string, number, string, string]; });
  const byCat = ([["Work","#68a9ff"],["Health","#55c99a"],["Money","#f5bd67"],["Growth","#a98bee"],["People","#e78dbd"]] as const).map(([c, color]) => {
    const l = goals.filter(g => g.category === c); const v = l.length ? Math.round(l.reduce((n, g) => n + g.progress, 0) / l.length) : 0;
    return [c, v, v + "%", color] as [string, number, string, string]; });
  const cards = [
    ["✅ Habit completion", planned ? Math.round(completed / planned * 100) + "%" : "No data", "#55c99a"],
    ["🏆 Best habit", Object.entries(per).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "No data", "#f5bd67"],
    ["🎯 Goals completed (all time)", `${goals.filter(g => g.progress === 100).length} of ${goals.length}`, "#68a9ff"],
    ["📔 Journal entries", String(data.journal.filter(j => j.date.startsWith(month) && j.content.trim()).length), "#a98bee"],
    ["💰 Income", money("income"), "#5fd0d6"], ["💸 Expenses", money("expense"), "#ed7777"],
    ["😊 Moods", [...new Set(moods)].map(e => `${e} ${moods.filter(x => x === e).length}`).join("  ") || "No data", "#e78dbd"],
  ];
  return <main><h1>Dashboard</h1><input type="month" aria-label="Month" value={month} onChange={e => e.target.value && setMonth(e.target.value)} />
    <div className="goals" style={{ marginTop: 12 }}>
      <Bars title="💰 Money this month" rows={([["Income", sumOf("income"), "#55c99a"], ["Expenses", sumOf("expense"), "#ed7777"], ["Saved", sumOf("save") - sumOf("withdraw"), "#a98bee"]] as const).map(([l, v, c]) => [l, v, v.toLocaleString("en"), c])} />
      <Bars title="✅ Habits, last 7 days" rows={week} max={100} />
      <Bars title="🎯 Goals by category" rows={byCat} max={100} />
    </div>
    <div className="goals" style={{ marginTop: 12 }}>{cards.map(([n, v, c]) => <article className="panel" key={n} style={{ background: c + "26", borderColor: c }}><small>{n}</small><h2 dir="auto">{v}</h2></article>)}</div>
    <Weekly />
    <Questions id={"review:" + month} title="📝 Monthly reflection" questions={["What went well this month?","What was difficult?","What did I learn?","What should I improve next month?","What am I proud of?"]} />
    <h2>🎆 {month.slice(0, 4)} in numbers</h2><p className="panel">✅ {data.done.filter(d => d.completed && d.date.startsWith(month.slice(0, 4))).length} habit completions · 📔 {data.journal.filter(j => j.date.startsWith(month.slice(0, 4)) && j.content.trim()).length} journal entries · 🎯 {goals.filter(g => g.progress === 100).length} goals completed</p>
    <details><summary>Year-end reflection</summary><Questions id={"year:" + month.slice(0, 4)} title={"Reflecting on " + month.slice(0, 4)} questions={["My biggest achievement","My biggest challenge","What changed in my life?","What am I most proud of?","What do I want to improve next year?"]} /></details>
    <Progress />
  </main>;
}
