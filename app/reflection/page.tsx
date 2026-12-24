"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../../lib/db";
import List from "../../components/List";
export default function Reflection() {
  const final = useLiveQuery(async () => (await db.kv.get("final"))?.value ?? "", []);
  return <main><h1>Look back to 2026</h1>
    <div className="goals"><List list="keep" color="#55c99a" heading="What should I keep from 2026?" /><List list="stop" color="#ed7777" heading="What should I stop doing?" /><List list="start" color="#68a9ff" heading="What should I start doing in 2027?" /></div>
    <h2>What do I want my 2027 self to thank my 2026 self for?</h2>
    {final !== undefined && <textarea dir="auto" aria-label="Final reflection" defaultValue={final} onChange={e => db.kv.put({ key: "final", value: e.target.value })} />}
  </main>;
}
