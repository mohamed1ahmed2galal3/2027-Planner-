import { createClient } from "@supabase/supabase-js";
import { Receiver } from "@upstash/qstash";
import { digest } from "../../../../lib/digest";
import { NextResponse, type NextRequest } from "next/server";
import { sendNotification, setVapidDetails } from "web-push";
export async function POST(req: NextRequest) {
  const env = process.env, body = await req.text();
  const receiver = new Receiver({ currentSigningKey: env.QSTASH_CURRENT_SIGNING_KEY!, nextSigningKey: env.QSTASH_NEXT_SIGNING_KEY! });
  const valid = await receiver.verify({ signature: req.headers.get("upstash-signature") ?? "", body }).catch(() => false);
  if (!valid) return new NextResponse("Invalid signature", { status: 401 });
  const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const { data: r, error } = await admin.from("reminders").select("*").eq("id", JSON.parse(body).id).maybeSingle();
  if (error) return new NextResponse("Database error", { status: 500 });
  if (!r) return NextResponse.json({ skipped: "deleted" });
  let message: string = r.message;
  if (r.kind !== "custom") {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: r.zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const mine = (table: string) => admin.from(table).select("*").eq("user_id", r.user_id);
    const results = await Promise.all([mine("habits"), mine("habit_completions").eq("date", today), mine("calendar_events"), mine("user_values").eq("key", "rest:" + today)]);
    if (results.some(x => x.error)) return new NextResponse("Database error", { status: 500 });
    const [habits, done, events, values] = results.map(x => x.data ?? []);
    const text = digest(r.kind, today, { habits, done, events, values });
    if (text === null) return NextResponse.json({ skipped: "nothing to send" });
    message = text;
  }
  const saved = await admin.from("notifications").insert({ user_id: r.user_id, title: r.title, message, delivery_key: req.headers.get("upstash-message-id") ?? crypto.randomUUID() });
  if (saved.error?.code === "23505") return NextResponse.json({ skipped: "duplicate" });
  if (saved.error) return new NextResponse("Database error", { status: 500 });
  setVapidDetails(env.VAPID_SUBJECT!, env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, env.VAPID_PRIVATE_KEY!);
  const { data: subs } = await admin.from("push_subscriptions").select("*").eq("user_id", r.user_id);
  await Promise.all((subs ?? []).map(s => sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title: r.title, body: message }))
    .catch(async e => { if (e.statusCode === 404 || e.statusCode === 410) await admin.from("push_subscriptions").delete().eq("id", s.id); else console.error(e); })));
  return NextResponse.json({ ok: true });
}
