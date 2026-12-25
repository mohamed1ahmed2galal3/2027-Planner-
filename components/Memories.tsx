"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { db, day, shift } from "../lib/db";
export default function Memories() {
  const thisWeek = day(shift(new Date(), -new Date().getDay()));
  const focus = useLiveQuery(async () => (await db.kv.get("focus:" + thisWeek))?.value, [thisWeek]);
  const past = useLiveQuery(() => db.journal.filter(j => j.date < day() && j.date.slice(8) === day().slice(8) && !!j.content.trim()).reverse().limit(3).toArray(), []) ?? [];
  const yesterday = useLiveQuery(async () => (await db.journal.get(day(shift(new Date(), -1))))?.content.trim(), [day()]);
  return <>
    {yesterday && <><h2>📖 Yesterday you wrote</h2><p className="panel pre" dir="auto">{yesterday}</p></>}
    {focus && <><h2>🎯 This week's focus</h2><p className="panel pre" dir="auto">{focus}</p></>}
    {past.length > 0 && <><h2>💭 Memories</h2>{past.map(j => <div key={j.date} className="panel chart"><small>{new Date(j.date + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</small><p className="pre" dir="auto">{j.content}</p></div>)}</>}
  </>;
}
