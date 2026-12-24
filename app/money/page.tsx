"use client";
import Savings from "../../components/Savings";
import Budgets from "../../components/Budgets";
import Bars from "../../components/Bars";
import { Trash2, Briefcase, HeartPulse, Coins, Sprout, Users } from "lucide-react";
import { toast, remove } from "../../components/Toast";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db, meta, day, gone, type Tx } from "../../lib/db";
const cats = { income: ["Salary","Freelance","Business","Gift","Other"], expense: ["Food","Transportation","Shopping","Education","Entertainment","Bills","Health","Other"], save: ["Savings"], withdraw: ["Savings"] };
const labels = { income: "Income", expense: "Expense", save: "Add to savings", withdraw: "Withdraw from savings" };
const egp = (p: number) => (p / 100).toLocaleString("en", { style: "currency", currency: "EGP" });
export default function Money() {
  const all = useLiveQuery(() => db.txs.filter(t => !t.deleted_at).toArray(), []) ?? [];
  const [month, setMonth] = useState(day().slice(0, 7));
  const [kind, setKind] = useState<Tx["kind"]>("expense");
  const sum = (l: Tx[], k: Tx["kind"]) => l.filter(t => t.kind === k).reduce((n, t) => n + t.piasters, 0);
  const rows = all.filter(t => t.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date));
  const upTo = all.filter(t => t.date.slice(0, 7) <= month);
  const saved = sum(upTo, "save") - sum(upTo, "withdraw");
  const spent = sum(rows, "expense");
  return <main><input type="month" aria-label="Month" value={month} onChange={e => e.target.value && setMonth(e.target.value)} />
    <div className="goals">{([["Income", sum(rows, "income")], ["Expenses", spent], ["Savings", saved], ["Available balance", sum(upTo, "income") - sum(upTo, "expense") - saved]] as const).map(([n, v]) => <article className="panel" key={n} style={{ background: ({ Income: "#55c99a", Expenses: "#ed7777", Savings: "#a98bee" } as Record<string,string>)[n] ?? "#2f6fd0", color: "#101827" }}><small>{n}</small><h2>{egp(v)}</h2></article>)}</div>
    <Bars title="This month" rows={([["Income", sum(rows, "income"), "#55c99a"], ["Expenses", spent, "#ed7777"], ["Saved", sum(rows, "save") - sum(rows, "withdraw"), "#a98bee"]] as const).map(([l, v, c]) => [l, v, egp(v), c])} />
    <form onSubmit={e => { e.preventDefault(); const f = e.currentTarget, d = new FormData(f); const piasters = Math.round(Number(d.get("amount")) * 100); const title = String(d.get("title")).trim(); if (!title || piasters <= 0) return;
      db.txs.add({ ...meta(), kind, title, piasters, category: String(d.get("category")), date: String(d.get("date")) }); f.reset(); toast("Transaction added"); }}>
      <select aria-label="Type" value={kind} onChange={e => setKind(e.target.value as Tx["kind"])}>{Object.entries(labels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <input name="title" required dir="auto" placeholder="Title" /><input name="amount" type="number" min="0.01" step="0.01" required placeholder="Amount" />
      <select name="category" aria-label="Category">{cats[kind].map(c => <option key={c}>{c}</option>)}</select>
      <input name="date" type="date" required defaultValue={day()} /><button>Add transaction</button></form>
    {spent > 0 && <article className="panel"><h3>Spending by category</h3>{cats.expense.map(c => { const v = sum(rows.filter(t => t.category === c), "expense"); return v > 0 && <p key={c}>{c}: {egp(v)}<progress value={v} max={spent} /></p>; })}</article>}
    <Budgets month={month} rows={rows} categories={cats.expense} />
    <Savings txs={all} />
    <h2>🧾 Transactions</h2>
    {rows.map(t => <p key={t.id} className="row"><span dir="auto">{t.date} {t.title} ({labels[t.kind]}, {t.category})</span><b>{egp(t.piasters)}</b><button onClick={() => remove(db.txs, t.id, "Transaction")} aria-label="Delete"><Trash2 size={15} /></button></p>)}
    {!rows.length && <p>No transactions this month yet.</p>}
  </main>;
}
