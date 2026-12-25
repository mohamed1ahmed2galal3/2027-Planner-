"use client";
import { Trash2, Briefcase, HeartPulse, Coins, Sprout, Users } from "lucide-react";
import { toast, remove } from "../../components/Toast";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db, meta, day, shift, occurs, gone, type Ev, type Repeat } from "../../lib/db";

export default function Calendar() {
  const [sel, setSel] = useState(() => new Date());
  const [view, setView] = useState<"month" | "week" | "day">("month");
  const [editing, setEditing] = useState<Ev | null>(null);
  const events = useLiveQuery(() => db.events.filter(e => !e.deleted_at).toArray(), []) ?? [];
  const on = (d: Date) => events.filter(e => occurs(e, d)).sort((a, b) => a.time.localeCompare(b.time));
  const first = new Date(sel.getFullYear(), sel.getMonth(), 1);
  const start = view === "month" ? shift(first, -first.getDay()) : shift(sel, -sel.getDay());
  const cells = view === "day" ? [] : Array.from({ length: view === "month" ? 42 : 7 }, (_, i) => shift(start, i));
  const move = (n: number) => setSel(view === "month" ? new Date(sel.getFullYear(), sel.getMonth() + n, 1) : shift(sel, n * (view === "week" ? 7 : 1)));
  const change = (e: Ev, patch: Partial<Ev>) => db.events.update(e.id, { ...patch, version: e.version + 1, updated_at: new Date().toISOString(), sync_status: "pending" });

  return <main>
    <div className="chips">
      <button aria-label="Previous" onClick={() => move(-1)}>‹</button><button onClick={() => setSel(new Date())}>Today</button><button aria-label="Next" onClick={() => move(1)}>›</button>
      <h2>{sel.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h2>
      {(["month", "week", "day"] as const).map(v => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{v}</button>)}
    </div>
    <div className="today-banner"><b>{new Date().getDate()}</b><div><strong>{new Date().toLocaleDateString("en-GB", { weekday: "long" })}</strong><span>{new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</span></div></div>
    {view !== "day" && <div className="weekdays">{["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"].map((n, i) => <div key={n} aria-current={i === new Date().getDay() ? "date" : undefined} style={{ "--c": ["#ff7a7a","#ffa94d","#ffd43b","#69db7c","#38d9c9","#74a9ff","#c495fd"][i] } as React.CSSProperties}>{n.slice(0, 3)}<span>{n.slice(3)}</span></div>)}</div>}
    <div className="cal">{cells.map(d => <button key={day(d)} className={day(d) === day() ? "is-today" : undefined} aria-pressed={day(d) === day(sel)} style={{ opacity: view === "month" && d.getMonth() !== sel.getMonth() ? 0.4 : 1 }} onClick={() => setSel(d)}>
      <b>{d.getDate()}</b>{on(d).slice(0, 3).map(e => <span key={e.id} dir="auto">{e.title}</span>)}
    </button>)}</div>
    <h3>{sel.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</h3>
    {on(sel).map(e => <p key={e.id} className="row"><span dir="auto">{e.time || "All day"} {e.title}{e.repeat !== "none" && ` (${e.repeat})`}</span><span>
      <button onClick={() => setEditing(e)}>Edit</button>
      {e.repeat !== "none" && <button onClick={() => { change(e, { skip: [...e.skip, day(sel)] }); toast("Removed from this day", () => change(e, { skip: e.skip })); }}>Delete this day</button>}
      <button onClick={() => remove(db.events, e.id, "Event")} aria-label="Delete"><Trash2 size={15} /></button></span></p>)}
    {!on(sel).length && <p>Nothing planned for this day.</p>}
    <form key={editing?.id ?? "new"} onSubmit={ev => { ev.preventDefault(); const f = ev.currentTarget, d = new FormData(f);
      const data = { title: String(d.get("title")).trim(), date: String(d.get("date")), time: String(d.get("time")), repeat: String(d.get("repeat")) as Repeat };
      if (!data.title) return;
      if (editing) { change(editing, data); setEditing(null); } else db.events.add({ ...meta(), ...data, skip: [] });
      f.reset(); toast("Event saved"); }}>
      <input name="title" required dir="auto" placeholder="Event title" defaultValue={editing?.title} />
      <input key={editing ? "edit" : day(sel)} name="date" type="date" required defaultValue={editing?.date ?? day(sel)} />
      <input name="time" type="time" aria-label="Time, empty for all day" defaultValue={editing?.time} />
      <select name="repeat" aria-label="Repeat" defaultValue={editing?.repeat ?? "none"}>{["none", "daily", "weekly", "monthly", "yearly"].map(r => <option key={r}>{r}</option>)}</select>
      <button>{editing ? "Save changes" : "Add event"}</button>
      {editing && <button type="button" onClick={() => setEditing(null)}>Cancel</button>}
    </form>
  </main>;
}
