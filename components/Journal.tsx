"use client";
import { useEffect, useRef } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../lib/db";
export default function Journal({ date }: { date: string }) {
  const entry = useLiveQuery(async () => ({ date, text: (await db.journal.get(date))?.content ?? "" }), [date]);
  const box = useRef<HTMLTextAreaElement>(null);
  // show text added elsewhere (quick add, sync) without disturbing typing
  useEffect(() => { if (box.current && entry && document.activeElement !== box.current) box.current.value = entry.text; }, [entry]);
  return <section><h2>Journal</h2>{entry?.date === date && <textarea ref={box} key={date} dir="auto" aria-label="Journal entry" placeholder="What happened today? What did you learn?" defaultValue={entry.text}
    onChange={e => db.journal.put({ date, content: e.target.value, updated_at: new Date().toISOString(), sync_status: "pending" })} />}</section>;
}
