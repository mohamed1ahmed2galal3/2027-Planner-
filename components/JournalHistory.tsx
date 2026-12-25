"use client";
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../lib/db";
export default function JournalHistory() {
  const [query, setQuery] = useState(""), [mood, setMood] = useState(""), [limit, setLimit] = useState(10);
  const data = useLiveQuery(async () => ({ entries: (await db.journal.toArray()).filter(j => j.content.trim()).sort((a, b) => b.date.localeCompare(a.date)), moods: new Map((await db.kv.where("key").startsWith("mood:").toArray()).map(k => [k.key.slice(5), k.value])) }), []);
  if (!data) return null;
  const found = data.entries.filter(j => j.content.toLowerCase().includes(query.trim().toLowerCase()) && (!mood || data.moods.get(j.date) === mood));
  return <details><summary>📚 Previous entries ({data.entries.length})</summary>
    <div className="chips"><input dir="auto" type="search" aria-label="Search journal" placeholder="Search your journal" value={query} onChange={e => setQuery(e.target.value)} />
      {["😄", "🙂", "😐", "🙁", "😞"].map(m => <button key={m} aria-pressed={mood === m} onClick={() => setMood(mood === m ? "" : m)}>{m}</button>)}</div>
    {found.slice(0, limit).map(j => <div key={j.date} className="panel chart"><small>{new Date(j.date + "T00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric" })} {data.moods.get(j.date)}</small><p className="pre" dir="auto">{j.content}</p></div>)}
    {!found.length && <p>No matching entries.</p>}
    {found.length > limit && <button onClick={() => setLimit(limit + 10)}>Show more</button>}
  </details>;
}
