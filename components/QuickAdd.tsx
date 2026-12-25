"use client";
import { useCurrency } from "../lib/currency";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Plus, X } from "lucide-react";
import { db, meta, day } from "../lib/db";
import { toast } from "./Toast";
export default function QuickAdd() {
  const [open, setOpen] = useState(false), [type, setType] = useState("expense"), currency = useCurrency();
  if (["/login", "/forgot-password", "/update-password"].includes(usePathname())) return null;
  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget), text = String(d.get("text")).trim();
    if (!text) return;
    if (type === "expense") {
      const piasters = Math.round(Number(d.get("amount")) * 100);
      if (piasters <= 0) return;
      await db.txs.add({ ...meta(), kind: "expense", title: text, piasters, category: String(d.get("category")), date: day() });
    } else if (type === "task") await db.events.add({ ...meta(), title: text, date: day(), time: String(d.get("time")), repeat: "none", skip: [] });
    else await db.transaction("rw", db.journal, async () => {
      const old = (await db.journal.get(day()))?.content;
      await db.journal.put({ date: day(), content: old ? `${old}\n${text}` : text, updated_at: new Date().toISOString(), sync_status: "pending" });
    });
    setOpen(false); toast("Added");
  };
  return <>
    <button className="fab" aria-label={open ? "Close quick add" : "Quick add"} onClick={() => setOpen(!open)}>{open ? <X /> : <Plus />}</button>
    {open && <form className="quick panel" onSubmit={save}>
      <div className="chips">{[["expense", "💸 Expense"], ["task", "📌 Task"], ["note", "📝 Note"]].map(([k, l]) => <button type="button" key={k} aria-pressed={type === k} onClick={() => setType(k)}>{l}</button>)}</div>
      <input name="text" required autoFocus dir="auto" aria-label="Text" placeholder={type === "note" ? "Write a note" : "Title"} />
      {type === "expense" && <><input name="amount" type="number" min="0.01" step="0.01" required placeholder={`Amount (${currency})`} />
        <select name="category" aria-label="Category">{["Food","Transportation","Shopping","Education","Entertainment","Bills","Health","Other"].map(c => <option key={c}>{c}</option>)}</select></>}
      {type === "task" && <input name="time" type="time" aria-label="Time, optional" />}
      <button>Save</button>
    </form>}
  </>;
}
