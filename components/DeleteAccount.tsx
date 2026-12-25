"use client";
import { useState } from "react";
import { db } from "../lib/db";
import { supabase } from "../lib/supabase/client";
import { toast } from "./Toast";
export default function DeleteAccount() {
  const [text, setText] = useState("");
  const run = async () => {
    const res = await fetch("/api/account", { method: "DELETE" }).catch(() => null);
    if (!res?.ok) return toast((await res?.json().catch(() => null))?.error ?? "You need a connection for this.");
    await db.delete();
    localStorage.removeItem("planner-uid"); if (db.name === "planner") localStorage.removeItem("planner-owner");
    await supabase().auth.signOut({ scope: "local" });
    location.assign("/login");
  };
  return <details><summary>Delete my account</summary><p>This permanently deletes your account and all its data. Download a backup first. Type DELETE to confirm.</p>
    <div className="chips"><input aria-label="Type DELETE" value={text} onChange={e => setText(e.target.value)} /><button disabled={text !== "DELETE"} onClick={run} style={{ background: "#ed7777", color: "#101827" }}>Delete forever</button></div></details>;
}
