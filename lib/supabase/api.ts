import type { SupabaseClient } from "@supabase/supabase-js";
import type { Api } from "../sync";
export const supabaseApi = (s: SupabaseClient): Api => ({
  async pull(table) {
    const rows = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await s.from(table).select("*").order("id").range(from, from + 999);
      if (error) throw error;
      rows.push(...data);
      if (data.length < 1000) return rows;
    }
  },
  async insert(table, row) { const { error } = await s.from(table).insert(row); if (error) throw error; },
  async update(table, match, version, row) {
    const { data, error } = await s.from(table).update(row).match(match).eq("version", version).select("id");
    if (error) throw error;
    if (!data.length) throw new Error("Changed on another device, retrying at next sync");
  },
});
