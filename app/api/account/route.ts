import { createClient } from "@supabase/supabase-js";
import { Client } from "@upstash/qstash";
import { NextResponse, type NextRequest } from "next/server";
import { serverClient } from "../../../lib/supabase/server";
export async function DELETE(req: NextRequest) {
  const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
  if (req.headers.get("origin") !== req.nextUrl.origin) return fail("Forbidden", 403);
  const db = await serverClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return fail("Please log in again.", 401);
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return fail("Account deletion is not configured on the server.", 503);
  if (process.env.QSTASH_TOKEN) {
    const q = new Client({ token: process.env.QSTASH_TOKEN });
    const { data } = await db.from("reminders").select("repeat, qstash_id");
    for (const r of data ?? []) await (r.repeat === "once" ? q.messages.cancel(r.qstash_id) : q.schedules.delete(r.qstash_id)).catch(console.error);
  }
  const { error } = await createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } }).auth.admin.deleteUser(user.id);
  return error ? fail("Could not delete the account.", 500) : NextResponse.json({ ok: true });
}
