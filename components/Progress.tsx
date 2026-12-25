"use client";
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, day, shift, scheduled } from "../lib/db";
import { streaks } from "../lib/streak";
export default function Progress() {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const data = useLiveQuery(async () => ({ habits: await db.habits.toArray(), done: await db.done.toArray(), kv: await db.kv.toArray() }), []);
  if (!data) return null;
  const done = new Set(data.done.filter(d => d.completed).map(d => `${d.habit_id}|${d.date}`));
  const rest = new Set(data.kv.filter(k => k.key.startsWith("rest:") && k.value === "1").map(k => k.key.slice(5)));
  const best = Math.max(0, ...data.habits.filter(h => !h.deleted_at).map(h => streaks(h, done, rest).best));
  const days: Date[] = [];
  for (let d = new Date(year, 0, 1); d.getFullYear() === year; d = shift(d, 1)) days.push(d);
  return <section>
    <h2>🏅 Badges <small>longest streak: {best} days</small></h2>
    <div className="chips">{([[3,"🌱"],[7,"🔥"],[30,"🥈"],[100,"🏆"],[365,"👑"]] as const).map(([n, icon]) => <span key={n} className="panel badge" style={{ opacity: best >= n ? 1 : 0.35 }}>{icon}<br />{n} days</span>)}</div>
    <div className="chips"><h2>🗓️ Year map</h2><button aria-label="Previous year" onClick={() => setYear(year - 1)}>‹</button><b>{year}</b><button aria-label="Next year" onClick={() => setYear(year + 1)}>›</button></div>
    <div className="panel year">{days.map((d, i) => {
      const key = day(d), list = data.habits.filter(h => scheduled(h, d)), n = list.filter(h => done.has(`${h.id}|${key}`)).length, r = list.length ? n / list.length : 0;
      const color = rest.has(key) ? "#a98bee" : r ? `rgba(85,201,154,${0.25 + r * 0.75})` : "#293750";
      return <i key={key} title={`${key}: ${n}/${list.length}${rest.has(key) ? " (rest day)" : ""}`} style={{ background: color, gridRowStart: i === 0 ? d.getDay() + 1 : undefined }} />;
    })}</div>
  </section>;
}
