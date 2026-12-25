import Dexie, { type Table } from "dexie";
type Base = { id: string; updated_at: string; version: number; sync_status: "pending" | "synced"; deleted_at: string | null };
export type Habit = Base & { title: string; icon: string; color: string; days: number[]; start: string };
export type Done = { habit_id: string; date: string; completed: boolean };
export type Goal = Base & { title: string; category: string; progress: number; target?: string; description?: string; priority?: string; status?: string };
export const meta = (): Base => ({ id: crypto.randomUUID(), updated_at: new Date().toISOString(), version: 1, sync_status: "pending", deleted_at: null });
export const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const shift = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const scheduled = (h: Habit, d: Date) => !h.deleted_at && h.start <= day(d) && h.days.includes(d.getDay());

function dbName() {
  if (typeof window === "undefined") return "planner";
  const uid = localStorage.getItem("planner-uid");
  return !uid || uid === localStorage.getItem("planner-owner") ? "planner" : `planner-${uid}`;
}

export class DB extends Dexie {
  shadow!: Table<{ k: string; data: string | null }, string>; conflicts!: Table<{ n?: number; table: string; key: string; row: any }, number>;
  sgoals!: Table<SGoal, string>; events!: Table<Ev, string>; journal!: Table<Entry, string>; txs!: Table<Tx, string>; items!: Table<Item, string>; habits!: Table<Habit, string>; done!: Table<Done, [string, string]>; goals!: Table<Goal, string>;
  kv!: Table<{ key: string; value: string }, string>;
  constructor(name = dbName()) {
    super(name);
    this.version(1).stores({ habits: "id", done: "[habit_id+date],date", goals: "id", kv: "key" });
    this.version(2).stores({ journal: "date", txs: "id", items: "id" });
    this.version(3).stores({ events: "id" });
    this.version(4).stores({ sgoals: "id" });
    this.version(5).stores({ shadow: "k", conflicts: "++n" });
    this.on("populate", (tx) => {
      const seed = [["🌙","Sleep 8 hours","#2f45d6"],["🥗","Eat healthy","#3b7f4a"],["💧","Drink 2L water","#1c739b"],["📱","Social media under 3 hours","#5d4299"],["🕯️","Quiet time","#7a4a2b"],["🏋️","Workout","#9d3535"],["☁️","Reflection","#276f73"],["📖","Study","#2a549c"],["📝","Plan tomorrow's tasks","#506b2f"]];
      tx.table("habits").bulkAdd(seed.map(([icon, title, color]) => ({ ...meta(), icon, title, color, days: [0,1,2,3,4,5,6], start: day() })));
    });
  }
}
export const db = new DB();
export type Entry = { date: string; content: string; updated_at: string; sync_status: "pending" };
export type Tx = Base & { title: string; piasters: number; kind: "income" | "expense" | "save" | "withdraw"; category: string; date: string; goal_id?: string };
export type SGoal = Base & { name: string; target: number };
export type Item = Base & { list: string; title: string; done: boolean; url?: string; priority?: string; sort_order?: number };
export const gone = () => ({ deleted_at: new Date().toISOString(), updated_at: new Date().toISOString(), sync_status: "pending" as const });
export type Repeat = "none" | "daily" | "weekly" | "monthly" | "yearly";
export type Ev = Base & { title: string; date: string; time: string; repeat: Repeat; skip: string[]; end_time?: string; until?: string | null };
export function occurs(e: Ev, d: Date) {
  const key = day(d);
  if (e.deleted_at || key < e.date || e.skip.includes(key) || (!!e.until && key > e.until)) return false;
  const s = new Date(e.date + "T00:00");
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const sameDay = d.getDate() === Math.min(s.getDate(), last); // 31st falls on month end
  if (e.repeat === "daily") return true;
  if (e.repeat === "weekly") return d.getDay() === s.getDay();
  if (e.repeat === "monthly") return sameDay;
  if (e.repeat === "yearly") return sameDay && d.getMonth() === s.getMonth();
  return key === e.date;
}
