"use client";
import { Trash2, Briefcase, HeartPulse, Coins, Sprout, Users } from "lucide-react";
import { toast, remove } from "./Toast";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db, meta, gone } from "../lib/db";
export default function List({ list, heading, color }: { list: string; heading: string; color?: string }) {
  const items = useLiveQuery(() => db.items.filter(i => i.list === list && !i.deleted_at).toArray(), [list]) ?? [];
  const [title, setTitle] = useState("");
  return <article className="panel" style={color ? { background: color + "26", borderColor: color } : undefined}><h3 dir="auto" style={{ color }}>{heading}</h3><small>{items.filter(i => i.done).length} of {items.length} done</small>
    {items.map(i => <p key={i.id} className="row"><label><input type="checkbox" checked={i.done} onChange={() => db.items.update(i.id, { done: !i.done, sync_status: "pending" })} /> <span dir="auto">{i.title}</span></label>
      <button aria-label={"Delete " + i.title} onClick={() => remove(db.items, i.id, "Item")}><Trash2 size={15} /></button></p>)}
    <form onSubmit={e => { e.preventDefault(); if (!title.trim()) return; db.items.add({ ...meta(), list, title: title.trim(), done: false }); setTitle(""); toast("Item added"); }}>
      <input required dir="auto" placeholder="New item" value={title} onChange={e => setTitle(e.target.value)} /><button>Add</button></form>
  </article>;
}
