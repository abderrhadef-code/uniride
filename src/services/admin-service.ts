import { hasSupabaseConfig } from "@/lib/env";
import { supabase } from "@/lib/supabase";
import { bootstrapUniversitySession } from "@/services/auth-service";
import { mapProfileRowToAdminReview } from "@/services/db-mappers";
import { useUniRideStore } from "@/store/use-uniride-store";
import type { AdminReviewItem, Profile } from "@/types/domain";

function canManageAccounts() {
  const state = useUniRideStore.getState();
  return Boolean(state.currentProfile?.is_admin || state.auth.role === "admin");
}

export async function listPendingUsers(): Promise<AdminReviewItem[]> {
  if (hasSupabaseConfig()) {
    const { data, error } = await supabase.rpc("list_pending_profiles");

    if (error) {
      // Surface the error for debugging (RLS issues will show up here)
      // Caller can log or display as needed.
      console.warn("listPendingUsers supabase error:", error);
      const fallback = await supabase
        .from("profiles")
        .select(
          "id,full_name,email,phone,role,is_admin,university_id_image,driver_license_image,is_verified,rating,created_at",
        )
        .order("created_at", { ascending: false });

      if (fallback.error) {
        console.warn("listPendingUsers fallback error:", fallback.error);
        return [];
      }

      const fallbackRows = ((fallback.data ?? []) as Profile[]).map((row) =>
        mapProfileRowToAdminReview(row as Record<string, any>),
      );
      console.log(
        "listPendingUsers -> fallback raw rows:",
        fallbackRows.length,
      );
      return fallbackRows.filter(
        (profile) => !profile.is_verified && profile.role !== "admin",
      );
    }

    // Log auth user and brief result to help debug RLS / identity issues.
    try {
      const { data: authUserData } = await supabase.auth.getUser();
      console.log(
        "listPendingUsers -> auth user:",
        authUserData?.user?.id,
        authUserData?.user?.email,
      );
    } catch (e) {
      console.warn("listPendingUsers -> failed to get auth user:", e);
    }

    console.log("listPendingUsers -> rows returned:", (data ?? []).length);

    const mappedRows = ((data ?? []) as Profile[]).map((row) =>
      mapProfileRowToAdminReview(row as Record<string, any>),
    );
    console.log("listPendingUsers -> rpc raw rows:", mappedRows.length);
    return mappedRows.filter(
      (profile) => !profile.is_verified && profile.role !== "admin",
    );
  }

  return useUniRideStore
    .getState()
    .adminReviews.filter(
      (profile) => !profile.is_verified,
    ) as AdminReviewItem[];
}

export async function approveUser(profileId: string) {
  if (hasSupabaseConfig()) {
    if (!canManageAccounts()) {
      return { ok: false, error: "Admin access required." };
    }

    const rpcResult = await supabase.rpc("set_profile_verification", {
      target_profile_id: profileId,
      target_is_verified: true,
    });

    if (rpcResult.error) {
      console.warn("approveUser rpc error:", rpcResult.error);

      const fallback = await supabase
        .from("profiles")
        .update({ is_verified: true })
        .eq("id", profileId)
        .select("id");

      if (fallback.error) {
        console.warn("approveUser fallback error:", fallback.error);
        return { ok: false, error: fallback.error.message };
      }
    }

    await bootstrapUniversitySession();
    return { ok: true };
  }

  useUniRideStore.getState().actions.verifyProfile(profileId, true);
  return { ok: true };
}

export async function rejectUser(profileId: string) {
  if (hasSupabaseConfig()) {
    if (!canManageAccounts()) {
      return { ok: false, error: "Admin access required." };
    }

    const rpcResult = await supabase.rpc("set_profile_verification", {
      target_profile_id: profileId,
      target_is_verified: false,
    });

    if (rpcResult.error) {
      console.warn("rejectUser rpc error:", rpcResult.error);

      const fallback = await supabase
        .from("profiles")
        .update({ is_verified: false })
        .eq("id", profileId)
        .select("id");

      if (fallback.error) {
        console.warn("rejectUser fallback error:", fallback.error);
        return { ok: false, error: fallback.error.message };
      }
    }

    await bootstrapUniversitySession();
    return { ok: true };
  }

  useUniRideStore.getState().actions.verifyProfile(profileId, false);
  return { ok: true };
}

export async function suspendUser(profileId: string) {
  if (hasSupabaseConfig()) {
    if (!canManageAccounts()) {
      return { ok: false, error: "Admin access required." };
    }

    const rpcResult = await supabase.rpc("set_profile_verification", {
      target_profile_id: profileId,
      target_is_verified: false,
    });

    if (rpcResult.error) {
      console.warn("suspendUser rpc error:", rpcResult.error);

      const fallback = await supabase
        .from("profiles")
        .update({ is_verified: false })
        .eq("id", profileId)
        .select("id");

      if (fallback.error) {
        console.warn("suspendUser fallback error:", fallback.error);
        return { ok: false, error: fallback.error.message };
      }
    }

    await bootstrapUniversitySession();
    return { ok: true };
  }

  useUniRideStore.getState().actions.suspendProfile(profileId);
  return { ok: true };
}
