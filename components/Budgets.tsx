"use client";
import { useCurrency } from "../lib/currency";
import { useLiveQuery } from "dexie-react-hooks";
import { Trash2 } from "lucide-react";
import { db, type Tx } from "../lib/db";
import { toast } from "./Toast";
export default function Budgets({ month, rows, categories }: { month: string; rows: Tx[]; categories: string[] }) {
  const currency = useCurrency();
  const prefix = `budget:${month}:`;
  const list = useLiveQuery(() => db.kv.where("key").startsWith(prefix).toArray(), [prefix]) ?? [];
  return <section><h2>📊 Budgets</h2>{list.map(b => {
      const c = b.key.slice(prefix.length), limit = Number(b.value);
      const spent = rows.filter(t => t.kind === "expense" && t.category === c).reduce((n, t) => n + t.piasters, 0);
      const r = spent / limit, color = r > 1 ? "#ed7777" : r >= 0.8 ? "#f5a54a" : "#55c99a";
      return <div key={b.key} className="panel chart"><div className="row"><b>{c}</b><span>{(spent / 100).toLocaleString("en")} of {(limit / 100).toLocaleString("en")} {currency}{r > 1 ? " ⚠️ Over budget" : r >= 0.8 ? " ⚠️ Almost there" : ""}</span>
        <button aria-label="Delete budget" onClick={() => { db.kv.delete(b.key); toast("Budget deleted", () => db.kv.put(b)); }}><Trash2 size={15} /></button></div>
        <div className="bar solo"><div><i style={{ width: Math.min(100, r * 100) + "%", background: color }} /></div></div></div>; })}
    <form onSubmit={e => { e.preventDefault(); const f = e.currentTarget, d = new FormData(f); const limit = Math.round(Number(d.get("limit")) * 100);
      if (limit <= 0) return; db.kv.put({ key: prefix + d.get("category"), value: String(limit) }); f.reset(); toast("Budget saved"); }}>
      <select name="category" aria-label="Category">{categories.map(c => <option key={c}>{c}</option>)}</select>
      <input name="limit" type="number" min="1" required placeholder="Monthly limit" /><button>Set budget</button></form></section>;
}
