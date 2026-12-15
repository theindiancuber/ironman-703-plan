import { createClient } from "@supabase/supabase-js";
import type { Backend, Person, Data } from "./types";

const URL = "https://cjuligwzksalxggugdew.supabase.co";
const KEY = "sb_publishable_0e3ijtb2L7diJ0v0r_fRnw_r6H6iQ-5"; // publishable: safe to be public; RLS does the guarding
export const sb = createClient(URL, KEY, { auth: { flowType: "implicit", persistSession: true, detectSessionInUrl: true } });

const must = <T,>(r: { data: T; error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); return r.data; };

export function supabaseBackend(me: Person): Backend {
  return {
    async load() {
      const [w, c, s] = await Promise.all([
        sb.from("workouts").select("*").order("date"),
        sb.from("checkins").select("*"),
        sb.from("settings").select("person,level"),
      ]);
      return { workouts: must(w), checkins: must(c), settings: must(s) } as Data;
    },
    async saveWorkout(x) {
      const row = { ...x, person: me, updated_at: new Date().toISOString() };
      if (x.id) must(await sb.from("workouts").update(row).eq("id", x.id));
      else must(await sb.from("workouts").insert(row));
    },
    async deleteWorkout(id) { must(await sb.from("workouts").delete().eq("id", id)); },
    async saveCheckin(c) { must(await sb.from("checkins").upsert({ ...c, person: me, updated_at: new Date().toISOString() })); },
    async saveLevel(level) { must(await sb.from("settings").upsert({ person: me, level, updated_at: new Date().toISOString() })); },
    subscribe(onChange) {
      const ch = sb.channel("team")
        .on("postgres_changes", { event: "*", schema: "public", table: "workouts" }, onChange)
        .on("postgres_changes", { event: "*", schema: "public", table: "checkins" }, onChange)
        .on("postgres_changes", { event: "*", schema: "public", table: "settings" }, onChange)
        .subscribe();
      return () => { sb.removeChannel(ch); };
    },
  };
}
