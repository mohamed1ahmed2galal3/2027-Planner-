"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../lib/db";
export default function Journal({ date }: { date: string }) {
  const entry = useLiveQuery(async () => ({ date, text: (await db.journal.get(date))?.content ?? "" }), [date]);
  return <section><h2>Journal</h2>{entry?.date === date && <textarea key={date} dir="auto" aria-label="Journal entry" placeholder="What happened today? What did you learn?" defaultValue={entry.text}
    onChange={e => db.journal.put({ date, content: e.target.value, updated_at: new Date().toISOString(), sync_status: "pending" })} />}</section>;
}
