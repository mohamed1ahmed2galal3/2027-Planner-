"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../lib/db";
export default function Questions({ id, title, questions }: { id: string; title: string; questions: string[] }) {
  const data = useLiveQuery(async () => ({ id, values: new Map((await db.kv.where("key").startsWith(id + ":").toArray()).map(k => [k.key, k.value])) }), [id]);
  if (data?.id !== id) return null;
  const done = data.values.get(id + ":done") === "1";
  return <section className="panel chart"><h2>{title}</h2>
    {questions.map((q, i) => <label key={id + i}>{q}<textarea dir="auto" defaultValue={data.values.get(`${id}:${i}`)} onChange={e => db.kv.put({ key: `${id}:${i}`, value: e.target.value })} /></label>)}
    <button aria-pressed={done} onClick={() => db.kv.put({ key: id + ":done", value: done ? "0" : "1" })}>{done ? "✓ Completed" : "Mark as completed"}</button></section>;
}
