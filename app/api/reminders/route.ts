import { Client } from "@upstash/qstash";
import { NextResponse, type NextRequest } from "next/server";
import { serverClient } from "../../../lib/supabase/server";
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
async function context(req: NextRequest) {
  if (req.headers.get("origin") !== req.nextUrl.origin) return null;
  const db = await serverClient();
  const { data: { user } } = await db.auth.getUser();
  return user ? { db, user } : null;
}
const cancel = (q: Client, repeat: string, id: string) => (repeat === "once" ? q.messages.cancel(id) : q.schedules.delete(id));
export async function POST(req: NextRequest) {
  const ctx = await context(req);
  if (!ctx) return fail("Please log in again.", 401);
  const app = process.env.NEXT_PUBLIC_APP_URL, token = process.env.QSTASH_TOKEN;
  if (!app || !token) return fail("Reminders are not configured on the server yet.", 503);
  const b = await req.json().catch(() => null);
  const title = String(b?.title ?? "").trim().slice(0, 100), message = String(b?.message ?? "").trim().slice(0, 300);
  const kind = ["morning", "evening"].includes(b?.kind) ? b.kind : "custom";
  const repeat = String(b?.repeat), when = new Date(String(b?.when)), zone = String(b?.zone);
  if (!title || !["once", "daily", "weekly", "monthly"].includes(repeat) || isNaN(+when)) return fail("Check the title and time.");
  if (repeat === "once" && +when <= Date.now()) return fail("Pick a time in the future.");
  let parts: Record<string, string>;
  try { parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", hour: "numeric", minute: "numeric", day: "numeric", weekday: "short" }).formatToParts(when).map(p => [p.type, p.value])); }
  catch { return fail("Unknown timezone."); }
  const day = repeat === "monthly" ? parts.day : "*", weekday = repeat === "weekly" ? parts.weekday.toUpperCase() : "*";
  const id = crypto.randomUUID(), url = app.replace(/\/$/, "") + "/api/reminders/send", q = new Client({ token });
  let qstashId: string;
  try {
    qstashId = repeat === "once"
      ? (await q.publishJSON({ url, body: { id }, notBefore: Math.floor(+when / 1000) })).messageId
      : (await q.schedules.create({ destination: url, cron: `CRON_TZ=${zone} ${+parts.minute} ${+parts.hour} ${day} * ${weekday}`, body: JSON.stringify({ id }), headers: { "Content-Type": "application/json" } })).scheduleId;
  } catch (e) { console.error(e); return fail("The scheduler rejected this reminder.", 502); }
  const label = `${repeat}: ${when.toLocaleString("en-GB", { timeZone: zone })}`;
  const { error } = await ctx.db.from("reminders").insert({ id, kind, zone, title, message, repeat, label, qstash_id: qstashId });
  if (error) { await cancel(q, repeat, qstashId).catch(console.error); return fail("Could not save the reminder.", 500); }
  return NextResponse.json({ ok: true });
}
export async function DELETE(req: NextRequest) {
  const ctx = await context(req);
  if (!ctx) return fail("Please log in again.", 401);
  const { data } = await ctx.db.from("reminders").select("*").eq("id", req.nextUrl.searchParams.get("id") ?? "").single();
  if (!data) return fail("Reminder not found.", 404);
  // A one-time message that already ran cannot be cancelled; the send route ignores deleted reminders anyway.
  await cancel(new Client({ token: process.env.QSTASH_TOKEN! }), data.repeat, data.qstash_id).catch(console.error);
  const { error } = await ctx.db.from("reminders").delete().eq("id", data.id);
  return error ? fail("Could not delete.", 500) : NextResponse.json({ ok: true });
}
