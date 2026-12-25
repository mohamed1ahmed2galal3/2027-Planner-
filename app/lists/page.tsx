"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db, gone } from "../../lib/db";
import List from "../../components/List";
import { toast } from "../../components/Toast";
const defaults: Record<string, string> = { "Books to Read": "📚", "Places to Visit": "🗺️", "Gift Ideas": "🎁", "Movies & Series": "🎬", "Things to Buy": "🛍️" };
export default function Lists() {
  const kv = useLiveQuery(() => db.kv.toArray(), []) ?? [];
  const [name, setName] = useState(""), [query, setQuery] = useState("");
  const hidden = new Set(kv.filter(k => k.key.startsWith("hidden:") && k.value === "1").map(k => k.key.slice(7)));
  const all = [...new Set([...Object.keys(defaults), ...kv.filter(k => k.key.startsWith("list:")).map(k => k.value)])].filter(n => !hidden.has(n));
  const create = async (v: string) => { await db.kv.put({ key: "list:" + v, value: v }); await db.kv.put({ key: "hidden:" + v, value: "0" }); };
  const drop = async (v: string) => { await db.kv.delete("list:" + v); if (v in defaults) await db.kv.put({ key: "hidden:" + v, value: "1" }); };
  const rename = async (from: string, to: string) => {
    if (!to || to === from) return;
    if (all.includes(to)) return toast("A list with that name already exists");
    await create(to);
    await db.items.toCollection().modify(i => { if (i.list === from) { i.list = to; i.sync_status = "pending"; } });
    await drop(from); toast("List renamed");
  };
  const removeList = async (v: string) => {
    const ids = (await db.items.filter(i => i.list === v && !i.deleted_at).toArray()).map(i => i.id);
    await db.items.where("id").anyOf(ids).modify(i => { Object.assign(i, gone()); });
    await drop(v);
    toast("List deleted", async () => { await create(v); await db.items.where("id").anyOf(ids).modify(i => { i.deleted_at = null; i.sync_status = "pending"; }); });
  };
  return <main><form onSubmit={e => { e.preventDefault(); const v = name.trim(); if (!v) return; create(v); setName(""); toast("List added"); }}>
      <input required dir="auto" placeholder="New list name" value={name} onChange={e => setName(e.target.value)} /><button>Create list</button></form>
    <input type="search" dir="auto" aria-label="Find a list" placeholder="Find a list" value={query} onChange={e => setQuery(e.target.value)} />
    <div className="goals" style={{ marginTop: 12 }}>{all.filter(n => n.toLowerCase().includes(query.toLowerCase())).map((n, i) => <List key={n} list={n} heading={(defaults[n] ?? "✨") + " " + n} color={["#68a9ff","#55c99a","#e78dbd","#a98bee","#f5bd67","#5fd0d6"][i % 6]}
      actions={<details><summary>Edit list</summary><div className="chips"><input dir="auto" aria-label="Rename list" defaultValue={n} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} onBlur={e => rename(n, e.target.value.trim())} /><button onClick={() => removeList(n)}>Delete list</button></div></details>} />)}</div></main>;
}
