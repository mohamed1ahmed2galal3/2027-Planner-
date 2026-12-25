"use client";
import { useCallback, useEffect, useState } from "react";
import { BellRing, Trash2, Check } from "lucide-react";
import { supabase } from "../../lib/supabase/client";
import { enablePush } from "../../lib/push";
import { toast } from "../../components/Toast";
export default function Reminders() {
  const [reminders, setReminders] = useState<any[]>([]), [notes, setNotes] = useState<any[]>([]), [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const s = supabase();
    const [r, n] = await Promise.all([s.from("reminders").select("*").order("created_at"), s.from("notifications").select("*").order("created_at", { ascending: false }).limit(50)]);
    if (r.error || n.error) return toast("Could not load reminders. Check your connection.");
    setReminders(r.data); setNotes(n.data);
  }, []);
  useEffect(() => { load(); }, [load]);
  const run = async (job: PromiseLike<{ error: unknown }>) => { if ((await job).error) toast("That did not work. Try again."); load(); };
  const api = async (url: string, init: RequestInit) => {
    const res = await fetch(url, init).catch(() => null);
    if (!res?.ok) { toast((await res?.json().catch(() => null))?.error ?? "You need a connection for this."); return false; }
    await load(); return true;
  };
  return <main><h1>🔔 Reminders</h1>
    <button onClick={() => enablePush().then(() => toast("Notifications enabled on this device"), e => toast(e.message))}><BellRing size={16} /> Enable notifications on this device</button>
    <div className="goals">{([["morning", "🌅 Morning summary", "08:00"], ["evening", "🌙 Evening check-in", "21:00"]] as const).map(([kind, label, time]) => {
      const active = reminders.find(r => r.kind === kind);
      return <form key={kind} className="panel" onSubmit={async e => { e.preventDefault(); setBusy(true);
        const [h, m] = String(new FormData(e.currentTarget).get("time")).split(":").map(Number), when = new Date(); when.setHours(h, m, 0, 0);
        if (await api("/api/reminders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, title: label, repeat: "daily", when: when.toISOString(), zone: Intl.DateTimeFormat().resolvedOptions().timeZone }) })) toast("Reminder scheduled");
        setBusy(false); }}><b>{label}</b>{active ? <small>On, {active.label}. Delete it below to change the time.</small> : <><input name="time" type="time" required defaultValue={time} aria-label={label + " time"} /><button disabled={busy}>Turn on</button></>}</form>; })}</div>
    <form onSubmit={async e => { e.preventDefault(); const f = e.currentTarget, d = Object.fromEntries(new FormData(f)); setBusy(true);
      const ok = await api("/api/reminders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...d, when: new Date(String(d.when)).toISOString(), zone: Intl.DateTimeFormat().resolvedOptions().timeZone }) });
      if (ok) { f.reset(); toast("Reminder scheduled"); } setBusy(false); }}>
      <input name="title" required dir="auto" placeholder="Reminder title" /><input name="message" dir="auto" placeholder="Message (optional)" />
      <input name="when" type="datetime-local" required aria-label="First time" />
      <select name="repeat" aria-label="Repeat">{["once", "daily", "weekly", "monthly"].map(r => <option key={r}>{r}</option>)}</select>
      <button disabled={busy}>Add reminder</button></form>
    {reminders.map(r => <p key={r.id} className="panel row"><span dir="auto"><b>{r.title}</b><br /><small>{r.label}</small></span>
      <button aria-label="Delete reminder" onClick={async () => { if (await api("/api/reminders?id=" + r.id, { method: "DELETE" })) toast("Reminder deleted"); }}><Trash2 size={15} /></button></p>)}
    <h2>Notification center</h2>
    {notes.some(n => !n.read_at) && <button onClick={() => run(supabase().from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null))}>Mark all as read</button>}
    {notes.map(n => <p key={n.id} className="panel row" style={{ opacity: n.read_at ? 0.6 : 1 }}><span dir="auto"><b>{n.title}</b> {n.message}<br /><small>{new Date(n.created_at).toLocaleString("en-GB")}</small></span><span>
      {!n.read_at && <button aria-label="Mark as read" onClick={() => run(supabase().from("notifications").update({ read_at: new Date().toISOString() }).eq("id", n.id))}><Check size={15} /></button>}
      <button aria-label="Delete notification" onClick={() => run(supabase().from("notifications").delete().eq("id", n.id))}><Trash2 size={15} /></button></span></p>)}
    {!notes.length && <p>No notifications yet.</p>}
  </main>;
}
