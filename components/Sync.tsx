"use client";
import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { db } from "../lib/db";
import { sync } from "../lib/sync";
import { supabase } from "../lib/supabase/client";
import { supabaseApi } from "../lib/supabase/api";
let running = false;
export default function Sync({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState("Syncing…");
  const [round, setRound] = useState(0), [stale, setStale] = useState(false);
  const signedOutPage = ["/login", "/forgot-password", "/update-password"].includes(usePathname());
  const run = useCallback(async () => {
    if (running) return;
    if (!navigator.onLine) return setStatus("Offline");
    running = true;
    const job = async () => {
      const client = supabase(), { data } = await client.auth.getSession();
      if (!data.session || data.session.user.id !== localStorage.getItem("planner-uid")) return;
      setStatus("Syncing…");
      const { pulled, errors } = await sync(db, supabaseApi(client));
      if (errors.length) console.error(errors);
      if (pulled) setStale(true);
      setStatus(errors.length ? "Sync error, tap to retry" : "Synced");
    };
    try { await (navigator.locks ? navigator.locks.request("planner-sync", job) : job()); }
    catch (e) { console.error(e); setStatus("Sync error, tap to retry"); }
    finally { running = false; }
  }, []);
  useEffect(() => {
    if (signedOutPage) return;
    run(); const timer = setInterval(() => document.visibilityState === "visible" && run(), 20000);
    const offline = () => setStatus("Offline");
    addEventListener("online", run); addEventListener("offline", offline); document.addEventListener("visibilitychange", run);
    return () => { clearInterval(timer); removeEventListener("online", run); removeEventListener("offline", offline); document.removeEventListener("visibilitychange", run); };
  }, [run, signedOutPage]);
  // Redraw the page with pulled data, but never while the user is typing
  useEffect(() => {
    if (!stale) return;
    const timer = setInterval(() => { if (!document.activeElement?.matches("input,textarea,select")) { setStale(false); setRound(r => r + 1); } }, 500);
    return () => clearInterval(timer);
  }, [stale]);
  return <><div key={round}>{children}</div>{!signedOutPage && <button className="sync" onClick={run}>{status}</button>}</>;
}
