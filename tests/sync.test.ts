import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { DB, meta } from "../lib/db";
import { sync, type Api, type Row } from "../lib/sync";

test("two devices", async () => {
  const server: Record<string, Row[]> = {};
  const api: Api = {
    async pull(t) { return structuredClone(server[t] ?? []); },
    async insert(t, r) { (server[t] ??= []).push({ id: crypto.randomUUID(), version: 1, ...r }); },
    async update(t, m, v, r) { const row = server[t].find(x => x.version === v && Object.entries(m).every(([k, val]) => x[k] === val))!; Object.assign(row, r, { version: v + 1 }); },
  };
  const a = new DB("a"), b = new DB("b"), run = async (d: DB) => assert.deepEqual((await sync(d, api)).errors, []);
  await a.open(); await b.open();
  await run(a); await run(b);
  assert.equal(server.habits.length, 9, "starter habits are not duplicated");
  assert.equal((await b.habits.toArray()).length, 9);
  const goal = { ...meta(), title: "Run", category: "Health", progress: 0 };
  await a.goals.add(goal); await run(a); await run(b);
  assert.equal((await b.goals.get(goal.id))?.title, "Run");
  await a.goals.update(goal.id, { progress: 30 }); await b.goals.update(goal.id, { progress: 70 }); // both offline
  await run(a); await run(b);
  assert.equal((await b.goals.get(goal.id))?.progress, 30);
  assert.equal((await b.conflicts.toArray())[0].row.progress, 70, "the other edit is kept");
  await b.kv.put({ key: "budget:x", value: "5" }); await run(b); await run(a);
  await a.kv.delete("budget:x"); await run(a); await run(b);
  assert.equal(await b.kv.get("budget:x"), undefined, "deletes travel");
});
