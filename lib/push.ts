import { supabase } from "./supabase/client";
export async function enablePush() {
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!key) throw new Error("Push is not configured yet.");
  if (!("PushManager" in window)) throw new Error("This browser has no push support. On iPhone, add the app to the Home Screen first.");
  if ((await Notification.requestPermission()) !== "granted") throw new Error("Notifications are blocked. Allow them in your browser settings.");
  if (!(await navigator.serviceWorker.getRegistration())) throw new Error("Push works on the deployed app, not in development mode.");
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const { endpoint, keys } = sub.toJSON();
  const { error } = await supabase().from("push_subscriptions").upsert({ endpoint, p256dh: keys!.p256dh, auth: keys!.auth }, { onConflict: "user_id,endpoint" });
  if (error) throw error;
}
export async function disablePush() {
  const sub = await (await navigator.serviceWorker?.getRegistration())?.pushManager.getSubscription();
  if (!sub) return;
  await supabase().from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
  await sub.unsubscribe();
}
