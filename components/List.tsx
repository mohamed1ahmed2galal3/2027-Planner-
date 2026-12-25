"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { toast, remove } from "./Toast";
import { db, meta, type Item } from "../lib/db";
const touch = (id: string, patch: Partial<Item>) => db.items.update(id, { ...patch, updated_at: new Date().toISOString(), sync_status: "pending" });
export default function List({ list, heading, color, actions }: { list: string; heading: string; color?: string; actions?: React.ReactNode }) {
  const items = useLiveQuery(async () => (await db.items.filter(i => i.list === list && !i.deleted_at).toArray()).sort((a, b) => (a.sort_order ?? 1e9) - (b.sort_order ?? 1e9) || a.title.localeCompare(b.title)), [list]) ?? [];
  const [title, setTitle] = useState("");
  const move = (i: number, by: number) => { const next = [...items]; [next[i], next[i + by]] = [next[i + by], next[i]]; next.forEach((x, n) => touch(x.id, { sort_order: n })); };
  const done = items.filter(i => i.done).length;
  return <article className="panel" style={color ? { background: color + "26", borderColor: color } : undefined}>
    <h3 dir="auto" style={{ color }}>{heading}</h3><small>{done} of {items.length} done</small><progress value={done} max={items.length || 1} />
    {items.map((i, n) => <div key={i.id} className="item">
      <div className="row"><input type="checkbox" aria-label="Done" checked={i.done} onChange={() => touch(i.id, { done: !i.done })} />
        <input className="bare" dir="auto" key={i.title} aria-label="Item title" defaultValue={i.title} onBlur={e => { const v = e.target.value.trim(); if (v && v !== i.title) touch(i.id, { title: v }); }} />
        {i.priority === "high" && "🔴"}{/^https?:\/\//i.test(i.url ?? "") && <a href={i.url} target="_blank" rel="noreferrer" aria-label="Open link">🔗</a>}</div>
      <details><summary>⋯</summary><div className="chips">
        <input type="url" aria-label="Link" placeholder="https://" defaultValue={i.url ?? ""} onBlur={e => touch(i.id, { url: e.target.value.trim() })} />
        <select aria-label="Priority" value={i.priority ?? "normal"} onChange={e => touch(i.id, { priority: e.target.value })}><option value="normal">Normal</option><option value="high">High</option><option value="low">Low</option></select>
        <button aria-label="Move up" disabled={n === 0} onClick={() => move(n, -1)}><ArrowUp size={15} /></button>
        <button aria-label="Move down" disabled={n === items.length - 1} onClick={() => move(n, 1)}><ArrowDown size={15} /></button>
        <button aria-label="Delete" onClick={() => remove(db.items, i.id, "Item")}><Trash2 size={15} /></button></div></details>
    </div>)}
    <form onSubmit={e => { e.preventDefault(); if (!title.trim()) return; db.items.add({ ...meta(), list, title: title.trim(), done: false, sort_order: items.length }); setTitle(""); toast("Item added"); }}>
      <input required dir="auto" placeholder="New item" value={title} onChange={e => setTitle(e.target.value)} /><button>Add</button></form>
    {actions}
  </article>;
}
