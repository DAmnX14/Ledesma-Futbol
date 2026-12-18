"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createClient, hasSupabase } from "@/lib/supabase/client";

/** Refresca la página cuando hay inserciones nuevas en una tabla (Supabase Realtime). */
export function LiveRefresh({ table, filter }: { table: "notifications" | "match_messages"; filter: string }) {
  const router = useRouter();
  useEffect(() => {
    if (!hasSupabase) return;
    const supabase = createClient();
    const channel = supabase.channel(`${table}-${filter}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table, filter }, () => router.refresh())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [table, filter, router]);
  return null;
}
