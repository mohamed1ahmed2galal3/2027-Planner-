import { createClient } from "@supabase/supabase-js";
import { Receiver } from "@upstash/qstash";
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
  const saved = await admin.from("notifications").insert({ user_id: r.user_id, title: r.title, message: r.message, delivery_key: req.headers.get("upstash-message-id") ?? crypto.randomUUID() });
  if (saved.error?.code === "23505") return NextResponse.json({ skipped: "duplicate" });
  if (saved.error) return new NextResponse("Database error", { status: 500 });
  setVapidDetails(env.VAPID_SUBJECT!, env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, env.VAPID_PRIVATE_KEY!);
  const { data: subs } = await admin.from("push_subscriptions").select("*").eq("user_id", r.user_id);
  await Promise.all((subs ?? []).map(s => sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title: r.title, body: r.message }))
    .catch(async e => { if (e.statusCode === 404 || e.statusCode === 410) await admin.from("push_subscriptions").delete().eq("id", s.id); else console.error(e); })));
  return NextResponse.json({ ok: true });
}
