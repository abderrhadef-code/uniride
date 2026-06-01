import { hasSupabaseConfig } from "@/lib/env";
import { supabase } from "@/lib/supabase";
import { useUniRideStore } from "@/store/use-uniride-store";
import type { Message } from "@/types/domain";

export async function listTripMessages(tripId: string): Promise<Message[]> {
  if (hasSupabaseConfig()) {
    const { data } = await supabase
      .from("messages")
      .select("*")
      .eq("trip_id", tripId)
      .order("created_at", { ascending: true });
    if (data) {
      return data as Message[];
    }
  }

  return useUniRideStore
    .getState()
    .messages.filter((message) => message.trip_id === tripId);
}

export async function sendTripMessage(
  payload: Omit<Message, "id" | "created_at"> & { message: string },
) {
  useUniRideStore.getState().actions.sendMessage(payload);
  return { ok: true };
}
