"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../lib/db";
import { toast } from "./Toast";
export default function Conflicts() {
  const list = useLiveQuery(() => db.conflicts.toArray(), []) ?? [];
  if (!list.length) return null;
  return <section><h2>Sync conflicts</h2><p>These were edited on two devices. The server copy is showing now.</p>
    {list.map(c => <p key={c.n} className="row"><span dir="auto">{c.table}: {c.row.title ?? c.row.name ?? c.row.content ?? c.row.value ?? c.key}</span><span>
      <button onClick={async () => { await db.table(c.table).put(c.row); await db.conflicts.delete(c.n!); toast("Your version restored"); }}>Use my version</button>
      <button onClick={() => db.conflicts.delete(c.n!)}>Keep server copy</button></span></p>)}</section>;
}
