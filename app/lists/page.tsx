"use client";
import { toast } from "../../components/Toast";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db } from "../../lib/db";
import List from "../../components/List";
const defaults = ["Books to Read", "Places to Visit", "Gift Ideas", "Movies & Series", "Things to Buy"];
export default function Lists() {
  const custom = useLiveQuery(() => db.kv.where("key").startsWith("list:").toArray(), []) ?? [];
  const [name, setName] = useState("");
  return <main><form onSubmit={e => { e.preventDefault(); const v = name.trim(); if (!v) return; db.kv.put({ key: "list:" + v, value: v }); setName(""); toast("List added"); }}>
      <input required dir="auto" placeholder="New list name" value={name} onChange={e => setName(e.target.value)} /><button>Create list</button></form>
    <div className="goals">{[...new Set([...defaults, ...custom.map(c => c.value)])].map((n, i) => <List key={n} list={n} heading={({ "Books to Read": "📚 ", "Places to Visit": "🗺️ ", "Gift Ideas": "🎁 ", "Movies & Series": "🎬 ", "Things to Buy": "🛍️ " }[n] ?? "✨ ") + n} color={["#68a9ff","#55c99a","#e78dbd","#a98bee","#f5bd67","#5fd0d6"][i % 6]} />)}</div></main>;
}
