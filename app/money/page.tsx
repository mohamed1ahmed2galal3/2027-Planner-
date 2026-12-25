"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { Trash2, Pencil } from "lucide-react";
import Bars from "../../components/Bars";
import Savings from "../../components/Savings";
import Budgets from "../../components/Budgets";
import { toast, remove } from "../../components/Toast";
import { useCurrency } from "../../lib/currency";
import { db, meta, day, type Tx } from "../../lib/db";
const cats = { income: ["Salary","Freelance","Business","Gift","Other"], expense: ["Food","Transportation","Shopping","Education","Entertainment","Bills","Health","Other"], save: ["Savings"], withdraw: ["Savings"] };
const labels = { income: "Income", expense: "Expense", save: "Add to savings", withdraw: "Withdraw from savings" };
export default function Money() {
  const all = useLiveQuery(() => db.txs.filter(t => !t.deleted_at).toArray(), []) ?? [];
  const currency = useCurrency();
  const [month, setMonth] = useState(day().slice(0, 7));
  const [kind, setKind] = useState<Tx["kind"]>("expense");
  const [editing, setEditing] = useState<Tx | null>(null);
  const [query, setQuery] = useState(""), [type, setType] = useState(""), [category, setCategory] = useState(""), [sort, setSort] = useState("date");
  const money = (p: number) => (p / 100).toLocaleString("en", { style: "currency", currency });
  const sum = (l: Tx[], k: Tx["kind"]) => l.filter(t => t.kind === k).reduce((n, t) => n + t.piasters, 0);
  const rows = all.filter(t => t.date.startsWith(month));
  const upTo = all.filter(t => t.date.slice(0, 7) <= month);
  const saved = sum(upTo, "save") - sum(upTo, "withdraw"), spent = sum(rows, "expense");
  const shown = rows.filter(t => (!type || t.kind === type) && (!category || t.category === category) && t.title.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => sort === "amount" ? b.piasters - a.piasters : b.date.localeCompare(a.date));
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = e.currentTarget, d = new FormData(f), piasters = Math.round(Number(d.get("amount")) * 100), title = String(d.get("title")).trim();
    if (!title || piasters <= 0) return;
    const data = { kind, title, piasters, category: String(d.get("category")), date: String(d.get("date")) };
    if (editing) await db.txs.update(editing.id, { ...data, version: editing.version + 1, updated_at: new Date().toISOString(), sync_status: "pending" });
    else await db.txs.add({ ...meta(), ...data });
    f.reset(); setEditing(null); toast(editing ? "Transaction updated" : "Transaction added");
  };
  return <main><input type="month" aria-label="Month" value={month} onChange={e => e.target.value && setMonth(e.target.value)} />
    <div className="goals">{([["Income", sum(rows, "income"), "#55c99a"], ["Expenses", spent, "#ed7777"], ["Savings", saved, "#a98bee"], ["Available balance", sum(upTo, "income") - sum(upTo, "expense") - saved, "#68a9ff"]] as const).map(([n, v, c]) => <article className="panel" key={n} style={{ background: c, color: "#101827" }}><small>{n}</small><h2>{money(v)}</h2></article>)}</div>
    <Bars title="This month" rows={([["Income", sum(rows, "income"), "#55c99a"], ["Expenses", spent, "#ed7777"], ["Saved", sum(rows, "save") - sum(rows, "withdraw"), "#a98bee"]] as const).map(([l, v, c]) => [l, v, money(v), c])} />
    <form id="tx-form" key={editing?.id ?? "new"} onSubmit={submit}>
      <select aria-label="Type" value={kind} disabled={!!editing?.goal_id} onChange={e => setKind(e.target.value as Tx["kind"])}>{Object.entries(labels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <input name="title" required dir="auto" placeholder="Title" defaultValue={editing?.title} />
      <input name="amount" type="number" min="0.01" step="0.01" required placeholder={`Amount (${currency})`} defaultValue={editing ? editing.piasters / 100 : undefined} />
      <select name="category" aria-label="Category" defaultValue={editing?.category}>{cats[kind].map(c => <option key={c}>{c}</option>)}</select>
      <input name="date" type="date" required defaultValue={editing?.date ?? day()} />
      <button>{editing ? "Save changes" : "Add transaction"}</button>{editing && <button type="button" onClick={() => setEditing(null)}>Cancel</button>}</form>
    {spent > 0 && <Bars title="Spending by category" rows={cats.expense.map(c => [c, sum(rows.filter(t => t.category === c), "expense")] as const).filter(x => x[1] > 0).map(([c, v]) => [c, v, money(v), "#f5bd67"])} />}
    <Budgets month={month} rows={rows} categories={cats.expense} />
    <Savings txs={all} />
    <h2>🧾 Transactions</h2>
    <div className="chips">
      <input type="search" dir="auto" aria-label="Search transactions" placeholder="Search" value={query} onChange={e => setQuery(e.target.value)} />
      <select aria-label="Filter by type" value={type} onChange={e => setType(e.target.value)}><option value="">All types</option>{Object.entries(labels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <select aria-label="Filter by category" value={category} onChange={e => setCategory(e.target.value)}><option value="">All categories</option>{[...new Set(Object.values(cats).flat())].map(c => <option key={c}>{c}</option>)}</select>
      <select aria-label="Sort" value={sort} onChange={e => setSort(e.target.value)}><option value="date">Newest first</option><option value="amount">Largest first</option></select></div>
    {shown.map(t => <div key={t.id} className="panel row chart"><span dir="auto"><b>{t.title}</b><br /><small>{t.date} · {labels[t.kind]} · {t.category}</small></span><b>{money(t.piasters)}</b><span>
      <button aria-label="Edit" onClick={() => { setKind(t.kind); setEditing(t); setTimeout(() => document.getElementById("tx-form")?.scrollIntoView({ behavior: "smooth", block: "center" })); }}><Pencil size={15} /></button>
      <button aria-label="Delete" onClick={() => { if (editing?.id === t.id) setEditing(null); remove(db.txs, t.id, "Transaction"); }}><Trash2 size={15} /></button></span></div>)}
    {!shown.length && <p>{rows.length ? "No transactions match your search." : "No transactions this month yet."}</p>}
  </main>;
}
