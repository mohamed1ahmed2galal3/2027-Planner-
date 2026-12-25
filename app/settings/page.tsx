"use client";
import { useCurrency } from "../../lib/currency";
import { Download, Upload } from "lucide-react";
import { supabase } from "../../lib/supabase/client";
import Conflicts from "../../components/Conflicts";
import { disablePush } from "../../lib/push";
import ThemePicker from "../../components/Theme";
import DeleteAccount from "../../components/DeleteAccount";
import { db } from "../../lib/db";
import { toast } from "../../components/Toast";
export default function Settings() {
  const currency = useCurrency();
  const exportData = async () => {
    const out: Record<string, unknown> = {};
    for (const t of db.tables.filter(t => t.name !== "shadow")) out[t.name] = await t.toArray();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: "application/json" }));
    a.download = "planner-backup.json"; a.click(); URL.revokeObjectURL(a.href); toast("Backup downloaded");
  };
  const restore = async (file?: File) => {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.habits)) throw new Error();
      await db.transaction("rw", db.tables, async () => { for (const t of db.tables.filter(t => t.name !== "shadow")) if (Array.isArray(data[t.name])) await t.bulkPut(data[t.name]); });
      toast("Backup restored");
    } catch { toast("This file is not a valid planner backup"); }
  };
  return <main><h1>Settings</h1><ThemePicker />
    <label className="chips">Currency <select value={currency} onChange={e => db.kv.put({ key: "currency", value: e.target.value })}>{["EGP","USD","EUR","GBP","SAR","AED"].map(c => <option key={c}>{c}</option>)}</select></label><div className="chips"><button onClick={exportData}><Download size={16} /> Download backup</button>
    <label><Upload size={16} /> Restore backup <input type="file" accept=".json" onChange={e => restore(e.target.files?.[0])} /></label></div>
    <button onClick={async () => { await disablePush().catch(console.error); const { error } = await supabase().auth.signOut({ scope: "local" }); if (error) toast("Could not log out. Try again."); else location.assign("/login"); }}>Log out</button>
    <Conflicts />
    <DeleteAccount />
    <p>Restoring replaces records that have the same ID and keeps the rest.</p></main>;
}
