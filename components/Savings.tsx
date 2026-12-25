"use client";
import { useCurrency } from "../lib/currency";
import { useLiveQuery } from "dexie-react-hooks";
import { Trash2 } from "lucide-react";
import { db, meta, day, type Tx } from "../lib/db";
import { toast, remove } from "./Toast";
export default function Savings({ txs }: { txs: Tx[] }) {
  const currency = useCurrency();
  const goals = useLiveQuery(() => db.sgoals.filter(g => !g.deleted_at).toArray(), []) ?? [];
  return <section><h2>🏦 Savings goals</h2><div className="goals">{goals.map(g => {
      const saved = txs.filter(t => t.goal_id === g.id).reduce((n, t) => n + (t.kind === "save" ? t.piasters : -t.piasters), 0);
      const pct = Math.max(0, Math.min(100, Math.round(saved / g.target * 100)));
      return <article key={g.id} className="panel"><h3 dir="auto">{g.name}</h3><progress value={pct} max={100} />
        <p>{(saved / 100).toLocaleString("en")} of {(g.target / 100).toLocaleString("en")} {currency} ({pct}%), {(Math.max(0, g.target - saved) / 100).toLocaleString("en")} left</p>
        <form onSubmit={e => { e.preventDefault(); const f = e.currentTarget;
          const kind = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "withdraw" ? "withdraw" : "save";
          const piasters = Math.round(Number(new FormData(f).get("amount")) * 100);
          if (piasters <= 0) return;
          if (kind === "withdraw" && piasters > saved) return toast("You can't withdraw more than you saved");
          db.txs.add({ ...meta(), kind, piasters, title: g.name, category: "Savings", date: day(), goal_id: g.id }); f.reset(); toast(kind === "save" ? "Money saved" : "Money withdrawn"); }}>
          <input name="amount" type="number" min="0.01" step="0.01" required placeholder="Amount" /><button value="save">Save</button><button value="withdraw">Withdraw</button></form>
        <button aria-label="Delete goal" onClick={() => remove(db.sgoals, g.id, "Savings goal")}><Trash2 size={15} /></button></article>; })}</div>
    <form onSubmit={e => { e.preventDefault(); const f = e.currentTarget, d = new FormData(f); const name = String(d.get("name")).trim(), target = Math.round(Number(d.get("target")) * 100);
      if (!name || target <= 0) return; db.sgoals.add({ ...meta(), name, target }); f.reset(); toast("Savings goal added"); }}>
      <input name="name" required dir="auto" placeholder="Goal name, e.g. New laptop" /><input name="target" type="number" min="1" required placeholder="Target amount" /><button>Add savings goal</button></form></section>;
}
