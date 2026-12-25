import type { DB } from "./db";
// Three-way sync: local row vs. server row vs. the copy saved at the last sync ("shadow").
export const TABLES = [ // [local, remote, key columns, data columns]; parents come before children
  ["habits","habits","id","title icon color days start"], ["done","habit_completions","habit_id date","habit_id date completed"],
  ["goals","goals","id","title category progress target description priority status"], ["journal","journal_entries","date","date content"],
  ["sgoals","savings_goals","id","name target"], ["txs","transactions","id","title piasters kind category date goal_id"],
  ["items","list_items","id","list title done url priority sort_order"], ["events","calendar_events","id","title date time repeat skip end_time until"], ["kv","user_values","key","key value"],
] as const;
export type Row = Record<string, any>;
export type Api = {
  pull(table: string): Promise<Row[]>;
  insert(table: string, row: Row): Promise<void>;
  update(table: string, match: Row, version: number, row: Row): Promise<void>;
};
export async function sync(db: DB, api: Api) {
  let pulled = 0; const errors: string[] = [];
  for (const [name, remote, keys, cols] of TABLES) {
    const table = db.table(name), keyCols = keys.split(" "), fields = cols.split(" ");
    const keyOf = (r: Row) => keyCols.map(k => r[k]).join("|");
    const canon = (r?: Row) => !r || r.deleted_at ? null : JSON.stringify(fields.map(f => r[f] === "" && ["target", "goal_id", "description", "priority", "status", "url", "end_time", "until"].includes(f) ? null : r[f] ?? null));
    const server = new Map((await api.pull(remote)).map(r => [keyOf(r), r]));
    const shadows = new Map((await db.shadow.where("k").startsWith(name + ":").toArray()).map(s => [s.k.slice(name.length + 1), s.data]));
    let local = new Map((await table.toArray()).map((r: Row) => [keyOf(r), r]));
    // First sync of a new device: drop untouched starter rows that the account already has
    if (!shadows.size && (name === "habits" || name === "goals")) {
      for (const [key, row] of local) {
        const twin = !server.has(key) && row.version === 1 && [...server.values()].find(s => s.title === row.title);
        if (!twin) continue;
        if (name === "habits") for (const d of await db.done.filter(d => d.habit_id === row.id).toArray()) {
          await db.done.delete([d.habit_id, d.date]); await db.done.put({ ...d, habit_id: twin.id });
        }
        await table.delete(row.id); local.delete(key);
      }
    }
    for (const key of new Set([...local.keys(), ...server.keys(), ...shadows.keys()])) {
      try {
        const mine = local.get(key), theirs = server.get(key);
        const L = canon(mine), R = canon(theirs);
        let S = shadows.get(key);
        // copies saved before a column was added are shorter: pad them so they don't look edited
        if (S) { const old = JSON.parse(S); S = JSON.stringify([...old, ...Array(fields.length - old.length).fill(null)]); }
        const remember = (data: string | null) => db.shadow.put({ k: `${name}:${key}`, data });
        if (L === R) { if (S !== R) await remember(R); continue; }
        const localChanged = S === undefined ? !!mine : L !== S;
        const remoteChanged = S === undefined ? !!theirs : R !== S;
        if (localChanged && !remoteChanged) {
          const data: Row = {};
          if (L !== null) JSON.parse(L).forEach((v: unknown, i: number) => (data[fields[i]] = v));
          data.deleted_at = L === null ? new Date().toISOString() : null;
          if (theirs) await api.update(remote, Object.fromEntries(keyCols.map(k => [k, theirs[k]])), theirs.version, data);
          else if (L !== null) await api.insert(remote, keys === "id" ? { id: mine!.id, ...data } : data);
          else continue;
          await remember(L);
          continue;
        }
        // The server copy wins here. If this device also changed the row, keep that copy for the user to restore.
        await db.transaction("rw", table, db.shadow, db.conflicts, async () => {
          const primary: any = name === "done" ? key.split("|") : key;
          if (canon(await table.get(primary)) !== L) return; // edited while we were syncing
          if (localChanged && mine) await db.conflicts.add({ table: name, key, row: mine });
          if (R !== null) {
            const data = Object.fromEntries(fields.map(f => [f, theirs![f]]));
            await table.put(keys === "id" ? { ...data, id: theirs!.id, version: theirs!.version, updated_at: theirs!.updated_at, deleted_at: null, sync_status: "synced" } : data);
          } else if (keys === "id" && mine) await table.update(primary, { deleted_at: theirs!.deleted_at });
          else await table.delete(primary);
          await remember(R); pulled++;
        });
      } catch (e) { errors.push(`${remote}: ${(e as Error).message}`); }
    }
  }
  return { pulled, errors };
}
