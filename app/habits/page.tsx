"use client";
import JournalHistory from "../../components/JournalHistory";
import Celebrate from "../../components/Celebrate";
import { streaks } from "../../lib/streak";
import { Trash2, Briefcase, HeartPulse, Coins, Sprout, Users } from "lucide-react";
import { toast, remove } from "../../components/Toast";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db, meta, day, shift, scheduled, type Habit } from "../../lib/db";

import Journal from "../../components/Journal";

const moods = ["😄", "🙂", "😐", "🙁", "😞"];

export default function Habits() {
  const [sel, setSel] = useState(() => new Date());
  const [title, setTitle] = useState(""); const [icon, setIcon] = useState("⭐"); const [color, setColor] = useState("#2a549c");
  const [days, setDays] = useState([0,1,2,3,4,5,6]);
  const habits = useLiveQuery(() => db.habits.toArray(), []) ?? [];
  const done = useLiveQuery(() => db.done.toArray(), []) ?? [];
  const kv = useLiveQuery(() => db.kv.toArray(), []) ?? [];
  const isDone = (h: Habit, d: Date) => done.some(x => x.habit_id === h.id && x.date === day(d) && x.completed);
  const stats = (d: Date) => { const l = habits.filter(h => scheduled(h, d)); const n = l.filter(h => isDone(h, d)).length; return { l, n, pct: l.length ? Math.round(n / l.length * 100) : 0 }; };
  const doneSet = new Set(done.filter(d => d.completed).map(d => `${d.habit_id}|${d.date}`));
  const rest = new Set(kv.filter(k => k.key.startsWith("rest:") && k.value === "1").map(k => k.key.slice(5)));
  const streak = (h: Habit) => streaks(h, doneSet, rest).current;
  const week = Array.from({ length: 7 }, (_, i) => shift(sel, i - sel.getDay()));
  const today = stats(sel), future = day(sel) > day();
  const mood = kv.find(x => x.key === "mood:" + day(sel))?.value;
  return <main>
    <section className="week">
      <button aria-label="Previous week" onClick={() => setSel(shift(sel, -7))}>‹</button>
      {week.map(d => <button key={day(d)} aria-pressed={day(d) === day(sel)} onClick={() => setSel(d)}>
        {d.toLocaleDateString("en", { weekday: "short", day: "numeric" })}
        <div className="ring" style={{ "--p": stats(d).pct } as React.CSSProperties}><span>{stats(d).pct}%</span></div>
        <span>{kv.find(x => x.key === "mood:" + day(d))?.value ?? "·"}</span>
      </button>)}
      <button aria-label="Next week" onClick={() => setSel(shift(sel, 7))}>›</button>
    </section>
    <Celebrate date={day(sel)} all={today.l.length > 0 && today.n === today.l.length} />
    <h2>{sel.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })} <small>{today.n} of {today.l.length}</small></h2>
    <div className="chips">Mood {moods.map(m => <button key={m} aria-pressed={mood === m} onClick={() => db.kv.put({ key: "mood:" + day(sel), value: m })}>{m}</button>)}</div>
    <div className="cards">{today.l.map(h => <button key={h.id} className="card" disabled={future} aria-pressed={isDone(h, sel)} style={{ background: h.color }}
      onClick={() => db.done.put({ habit_id: h.id, date: day(sel), completed: !isDone(h, sel) })}>
      <i>{isDone(h, sel) ? "✓" : ""}</i>{streak(h) > 0 && <em>🔥 {streak(h)}</em>}<b>{h.icon}</b><span dir="auto">{h.title}</span>
    </button>)}</div>
    <details><summary>Edit habits</summary>{habits.filter(h => !h.deleted_at).map(h => { const edit = (patch: Partial<Habit>) => db.habits.update(h.id, { ...patch, updated_at: new Date().toISOString(), version: h.version + 1, sync_status: "pending" }); return <div key={h.id} className="chips panel">
      <input aria-label="Icon" size={3} defaultValue={h.icon} onBlur={e => e.target.value.trim() && edit({ icon: e.target.value.trim() })} />
      <input aria-label="Habit name" dir="auto" defaultValue={h.title} onBlur={e => e.target.value.trim() && edit({ title: e.target.value.trim() })} />
      <input type="color" aria-label="Color" value={h.color} onChange={e => edit({ color: e.target.value })} />
      {["Su","Mo","Tu","We","Th","Fr","Sa"].map((n, i) => <label key={n}><input type="checkbox" checked={h.days.includes(i)} onChange={() => { const next = h.days.includes(i) ? h.days.filter(x => x !== i) : [...h.days, i]; if (next.length) edit({ days: next }); }} />{n}</label>)}
      <button aria-label="Delete" onClick={() => remove(db.habits, h.id, "Habit")}><Trash2 size={15} /></button></div>; })}</details>
    <Journal date={day(sel)} />
    <JournalHistory />
    <form onSubmit={e => { e.preventDefault(); if (!title.trim() || !days.length) return; db.habits.add({ ...meta(), title: title.trim(), icon, color, days, start: day() }); setTitle(""); toast("Habit added"); }}>
      <input required dir="auto" placeholder="New habit" value={title} onChange={e => setTitle(e.target.value)} />
      <input aria-label="Emoji" size={3} value={icon} onChange={e => setIcon(e.target.value)} />
      <input type="color" aria-label="Color" value={color} onChange={e => setColor(e.target.value)} />
      {["Su","Mo","Tu","We","Th","Fr","Sa"].map((n, i) => <label key={n}><input type="checkbox" checked={days.includes(i)} onChange={() => setDays(days.includes(i) ? days.filter(x => x !== i) : [...days, i])} />{n}</label>)}
      <button>Add habit</button>
    </form>
  </main>;
}
