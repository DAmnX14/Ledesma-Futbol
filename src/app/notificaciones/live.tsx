"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createClient, hasSupabase } from "@/lib/supabase/client";

/** Tiempo real: cuando llega una notificación nueva, refresca la lista. */
export function LiveNotifications({ userId }: { userId: string }) {
  const router = useRouter();
  useEffect(() => {
    if (!hasSupabase) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`notificaciones-${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, () => router.refresh())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [userId, router]);
  return null;
}
