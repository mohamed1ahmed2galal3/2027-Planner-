"use client";
import { useEffect, useState } from "react";
import type { Table } from "dexie";
type T = { msg: string; undo?: () => void };
export const toast = (msg: string, undo?: () => void) => window.dispatchEvent(new CustomEvent<T>("toast", { detail: { msg, undo } }));
export function remove(table: Table<any, any>, id: string, label: string) {
  const set = (v: string | null) => table.where("id").equals(id).modify(r => { r.deleted_at = v; r.version++; r.updated_at = new Date().toISOString(); r.sync_status = "pending"; });
  set(new Date().toISOString()); toast(label + " deleted", () => set(null));
}
export default function Toaster() {
  const [t, setT] = useState<T | null>(null);
  useEffect(() => { const on = (e: Event) => setT((e as CustomEvent<T>).detail); window.addEventListener("toast", on); return () => window.removeEventListener("toast", on); }, []);
  useEffect(() => { if (!t) return; const id = setTimeout(() => setT(null), 5000); return () => clearTimeout(id); }, [t]);
  return <div role="status">{t && <div className="toast">{t.msg}{t.undo && <button onClick={() => { t.undo!(); setT(null); }}>Undo</button>}</div>}</div>;
}
