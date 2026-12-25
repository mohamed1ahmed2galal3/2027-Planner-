"use client";
import { Trash2, Briefcase, HeartPulse, Coins, Sprout, Users } from "lucide-react";
import { toast, remove } from "../components/Toast";
import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";
import { db, meta, type Goal } from "../lib/db";

const cats: Record<string, string> = { Work: "#68a9ff", Health: "#55c99a", Money: "#f5bd67", Growth: "#a98bee", People: "#e78dbd" };

export default function Home() {
  const goals = useLiveQuery(() => db.goals.filter(g => !g.deleted_at).toArray(), []) ?? [];
  const vision = useLiveQuery(async () => (await db.kv.get("vision2"))?.value ?? "2027 is the year I " + ((await db.kv.get("vision"))?.value ?? ""), []);
  useEffect(() => { db.transaction("rw", db.goals, db.kv, async () => {
    if (await db.kv.get("seeded")) return;
    await db.kv.put({ key: "seeded", value: "1" });
    if (await db.goals.count()) return;
    const seed: [string, string, number][] = [["Read 24 books","Growth",25],["Run 5K without stopping","Health",40],["Save 100,000 EGP","Money",15],["Finish a professional course","Work",60],["Order a whole meal in Spanish","Growth",10],["Host a dinner every month","People",8]];
    await db.goals.bulkAdd(seed.map(([title, category, progress]) => ({ ...meta(), title, category, progress })));
  }); }, []);
  const [filter, setFilter] = useState("All");
  const [title, setTitle] = useState(""); const [category, setCategory] = useState("Work");
  const save = (g: Goal, patch: Partial<Goal>) => db.goals.update(g.id, { ...patch, version: g.version + 1, updated_at: new Date().toISOString(), sync_status: "pending" });
  return <main className="home">
    <aside className="vision">
      <h1>2027</h1>
      {vision !== undefined && <textarea dir="auto" aria-label="My vision for 2027" defaultValue={vision} onChange={e => db.kv.put({ key: "vision2", value: e.target.value })} />}
      <svg viewBox="0 0 300 180" aria-hidden>
        <circle cx="80" cy="50" r="24" fill="#ffd978" />
        <path d="M205 25v70h-45z M212 45l35 50h-35z" fill="#fff4e6" /><path d="M150 100h110l-18 18h-72z" fill="#d9534f" />
        <path d="M0 112q40-16 80 0t80 0t80 0t60 0v68H0z" fill="#4fa9b8" /><path d="M0 148q75-28 150 0t150-4v36H0z" fill="#f3c98b" />
      </svg>
    </aside>
    <section>
      <div className="goals">
        {goals.filter(g => filter === "All" || g.category === filter).map(g => <article key={g.id} className="goal" style={{ "--c": cats[g.category] } as React.CSSProperties}>
          <div className="ring" style={{ "--p": g.progress } as React.CSSProperties}><span>{g.progress}%</span></div>
          <div><input className="title" key={g.title} dir="auto" aria-label="Goal title" defaultValue={g.title} onBlur={e => { const v = e.target.value.trim(); if (v && v !== g.title) { save(g, { title: v }); toast("Goal updated"); } }} /><small>{(() => { const I = { Work: Briefcase, Health: HeartPulse, Money: Coins, Growth: Sprout, People: Users }[g.category]; return I && <I size={14} />; })()} {g.category}</small></div>
          <details className="wide"><summary>Details</summary>
          <textarea className="wide" dir="auto" aria-label="Description" placeholder="Why does this goal matter?" defaultValue={g.description ?? ""} onBlur={e => { if (e.target.value !== (g.description ?? "")) save(g, { description: e.target.value }); }} />
          <div className="wide chips">
            <select aria-label="Status" value={g.status ?? "in_progress"} onChange={e => save(g, e.target.value === "completed" ? { status: "completed", progress: 100 } : { status: e.target.value })}>{[["not_started","Not started"],["in_progress","In progress"],["completed","Completed ✓"],["paused","Paused ⏸"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <select aria-label="Priority" value={g.priority ?? "medium"} onChange={e => save(g, { priority: e.target.value })}>{[["high","🔴 High"],["medium","🟡 Medium"],["low","🟢 Low"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div className="chips">
            <select aria-label="Goal category" value={g.category} onChange={e => save(g, { category: e.target.value })}>{Object.keys(cats).map(c => <option key={c}>{c}</option>)}</select>
            <input type="date" aria-label="Target date" value={g.target ?? ""} onChange={e => save(g, { target: e.target.value })} /></div>
          </details>
          <input type="range" aria-label="Progress" value={g.progress} onChange={e => save(g, { progress: +e.target.value })} />
          <button onClick={() => remove(db.goals, g.id, "Goal")} aria-label="Delete"><Trash2 size={15} /></button>
        </article>)}
        {!goals.length && <p>Add your first goal for the year below.</p>}
      </div>
      <div className="chips">{["All", ...Object.keys(cats)].map(c => <button key={c} aria-pressed={filter === c} onClick={() => setFilter(c)}>{c}</button>)}</div>
      <form onSubmit={e => { e.preventDefault(); if (!title.trim()) return; db.goals.add({ ...meta(), title: title.trim(), category, progress: 0 }); setTitle(""); toast("Goal added"); }}>
        <input required dir="auto" placeholder="New goal" value={title} onChange={e => setTitle(e.target.value)} />
        <select aria-label="Category" value={category} onChange={e => setCategory(e.target.value)}>{Object.keys(cats).map(c => <option key={c}>{c}</option>)}</select>
        <button>Add goal</button>
      </form>
    </section>
  </main>;
}
