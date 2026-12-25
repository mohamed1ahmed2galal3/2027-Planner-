"use client";
import Memories from "../../components/Memories";
import Celebrate from "../../components/Celebrate";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db, day, scheduled, occurs } from "../../lib/db";

export default function Today() {
  const data = useLiveQuery(async () => ({ habits: await db.habits.toArray(), done: await db.done.where("date").equals(day()).toArray(), events: await db.events.toArray(), kv: await db.kv.toArray() }), []);
  if (!data) return <main>Loading…</main>;
  const now = new Date(), hour = now.getHours();
  const value = (key: string) => data.kv.find(x => x.key === key)?.value;
  const habits = data.habits.filter(h => scheduled(h, now));
  const isDone = (id: string) => data.done.some(d => d.habit_id === id && d.completed);
  const n = habits.filter(h => isDone(h.id)).length, pct = habits.length ? Math.round(n / habits.length * 100) : 0;
  const events = data.events.filter(e => occurs(e, now)).sort((a, b) => a.time.localeCompare(b.time));
  return <main>
    <div className="today-banner"><div className="ring" style={{ "--p": pct } as React.CSSProperties}><span>{pct}%</span></div><div>
      <strong>{hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"}{value("name") ? `, ${value("name")}` : ""}</strong>
      <span>{now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span></div></div>
    <input aria-label="Your name" dir="auto" placeholder="Your name" defaultValue={value("name")} onBlur={e => db.kv.put({ key: "name", value: e.target.value.trim() })} />
    <div className="chips">How do you feel? {["😄", "🙂", "😐", "🙁", "😞"].map(m => <button key={m} aria-pressed={value("mood:" + day()) === m} onClick={() => db.kv.put({ key: "mood:" + day(), value: m })}>{m}</button>)}</div>
    <Celebrate date={day()} all={habits.length > 0 && n === habits.length} />
    <button aria-pressed={value("rest:" + day()) === "1"} onClick={() => db.kv.put({ key: "rest:" + day(), value: value("rest:" + day()) === "1" ? "0" : "1" })}>{value("rest:" + day()) === "1" ? "😴 Rest day (tap to cancel)" : "😴 Make today a rest day"}</button>
    <h2>Habits <small>{n} of {habits.length}</small></h2>
    {habits.length > 0 && n === habits.length && <p className="panel">🎉 All done for today!</p>}
    <div className="chips">{habits.map(h => <button key={h.id} aria-pressed={isDone(h.id)} style={isDone(h.id) ? undefined : { background: h.color }} onClick={() => db.done.put({ habit_id: h.id, date: day(), completed: !isDone(h.id) })}>{isDone(h.id) ? "✓ " : ""}{h.icon} {h.title}</button>)}</div>
    <h2>Today's schedule</h2>
    {events.map(e => <p key={e.id} className="panel" dir="auto">{e.time || "All day"} · {e.title}</p>)}
    {!events.length && <p>Nothing planned. <Link href="/calendar">Open the calendar</Link></p>}
    <Memories />
  </main>;
}
