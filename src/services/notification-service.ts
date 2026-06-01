import { hasSupabaseConfig } from "@/lib/env";
import { supabase } from "@/lib/supabase";
import { useUniRideStore } from "@/store/use-uniride-store";
import type { NotificationItem } from "@/types/domain";

function isAdminProfile(profile: { is_admin?: boolean; role?: string }) {
  return Boolean(profile.is_admin || profile.role === "admin");
}

export async function listNotifications(
  userId: string,
): Promise<NotificationItem[]> {
  if (hasSupabaseConfig()) {
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (data) {
      return data as NotificationItem[];
    }
  }

  return useUniRideStore
    .getState()
    .notifications.filter((item) => item.user_id === userId);
}

export function markNotificationRead(notificationId: string) {
  useUniRideStore.getState().actions.markNotificationRead(notificationId);
}

export async function notifyTripEvent(
  userId: string,
  title: string,
  body: string,
) {
  useUniRideStore.getState().actions.addNotification({
    user_id: userId,
    title,
    body,
    read_status: "unread",
  });

  if (hasSupabaseConfig()) {
    const { error } = await supabase.from("notifications").insert({
      user_id: userId,
      title,
      body,
      read_status: "unread",
    });

    if (error) {
      console.warn("notifyTripEvent supabase error:", error);
    }

    return;
  }
}

export async function notifyAdminAccounts(title: string, body: string) {
  const state = useUniRideStore.getState();
  const adminProfiles = state.profiles.filter(isAdminProfile);

  if (!hasSupabaseConfig()) {
    adminProfiles.forEach((profile) => {
      state.actions.addNotification({
        user_id: profile.id,
        title,
        body,
        read_status: "unread",
      });
    });

    return { ok: true, count: adminProfiles.length };
  }

  const { data, error } = await supabase.rpc("notify_admin_accounts", {
    notification_title: title,
    notification_body: body,
  });

  if (error) {
    console.warn("notifyAdminAccounts supabase error:", error);
    return { ok: false, error: error.message };
  }

  return { ok: true, count: Number(data ?? 0) };
}
