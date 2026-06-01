import { hasSupabaseConfig } from "@/lib/env";
import { supabase } from "@/lib/supabase";
import {
    mapEmergencyAlertRow,
    mapMessageRow,
    mapNotificationRow,
    mapProfileRowToAdminReview,
    mapTripRow,
    mapVehicleRow,
} from "@/services/db-mappers";
import type { RegisterInput } from "@/store/use-uniride-store";
import { useUniRideStore } from "@/store/use-uniride-store";
import type {
    AdminReviewItem,
    Booking,
    EmergencyAlert,
    Message,
    NotificationItem,
    Profile,
    Trip,
    Vehicle,
} from "@/types/domain";

const emptyAuthState = {
  userId: null,
  email: null,
  phone: null,
  role: null,
  verificationStatus: "pending" as const,
  fullName: null,
  isAuthenticated: false,
  authError: null,
};

function profileFromUserMetadata(user: {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
}): Profile {
  const metadata = user.user_metadata ?? {};
  const role = (metadata.role as Profile["role"] | undefined) ?? "student";
  const isAdmin = Boolean(metadata.is_admin) || role === "admin";

  return {
    id: user.id,
    full_name:
      (metadata.full_name as string | undefined) ??
      user.email ??
      "UniRide member",
    email: user.email ?? "",
    phone: (metadata.phone as string | undefined) ?? "",
    role,
    is_admin: isAdmin,
    university_id_image:
      (metadata.university_id_image as string | undefined) ?? null,
    driver_license_image:
      (metadata.driver_license_image as string | undefined) ?? null,
    is_verified: isAdmin,
    rating: 0,
    created_at: new Date().toISOString(),
  };
}

async function loadDatabaseSnapshot(profile: Profile) {
  const isAdmin = Boolean(profile.is_admin || profile.role === "admin");

  const [
    profilesResult,
    vehiclesResult,
    tripsResult,
    bookingsResult,
    messagesResult,
    notificationsResult,
    emergencyAlertsResult,
  ] = await Promise.all([
    isAdmin
      ? supabase
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [profile], error: null }),
    supabase
      .from("vehicles")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("trips")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("messages")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("emergency_alerts")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  const profiles = ((profilesResult.data ?? [profile]) as Profile[]).map(
    (item) => ({
      ...item,
      is_admin: Boolean(item.is_admin),
    }),
  );
  const currentProfile = profiles.find((item) => item.id === profile.id) ?? {
    ...profile,
    is_admin: isAdmin,
    is_verified: profile.is_verified || isAdmin,
  };
  const currentIsAdmin = Boolean(
    currentProfile.is_admin || currentProfile.role === "admin",
  );

  const mappedVehicles = (vehiclesResult.data ?? []).map(
    mapVehicleRow,
  ) as Vehicle[];
  const mappedTrips = (tripsResult.data ?? []).map(mapTripRow) as Trip[];

  console.debug("[loadDatabaseSnapshot] counts:", {
    profiles: profiles.length,
    vehicles: mappedVehicles.length,
    trips: mappedTrips.length,
  });

  // Enrich trips with profile and vehicle info when those fields are missing
  const enrichedTrips = mappedTrips.map((t) => {
    const driverProfile = profiles.find((p) => p.id === t.driver_id);
    const vehicleForDriver = mappedVehicles.find(
      (v) => v.driver_id === t.driver_id,
    );

    return {
      ...t,
      driver_name: t.driver_name ?? driverProfile?.full_name ?? "Driver",
      driver_rating:
        Number(t.driver_rating ?? driverProfile?.rating ?? 0) > 0
          ? Number(t.driver_rating ?? driverProfile?.rating ?? 0)
          : 5,
      car_model:
        t.car_model ?? vehicleForDriver?.car_model ?? "University shuttle",
      license_plate: t.license_plate ?? vehicleForDriver?.license_plate,
      car_image: t.car_image ?? vehicleForDriver?.car_image ?? null,
    } as Trip;
  });

  console.debug(
    "[loadDatabaseSnapshot] example enrichedTrip:",
    enrichedTrips[0],
  );

  useUniRideStore.setState({
    currentProfile,
    profiles,
    vehicles: mappedVehicles,
    trips: enrichedTrips,
    bookings: (bookingsResult.data ?? []) as Booking[],
    messages: (messagesResult.data ?? []).map(mapMessageRow) as Message[],
    notifications: (notificationsResult.data ?? []).map(
      mapNotificationRow,
    ) as NotificationItem[],
    emergencyAlerts: (emergencyAlertsResult.data ?? []).map(
      mapEmergencyAlertRow,
    ) as EmergencyAlert[],
    adminReviews: currentIsAdmin
      ? (profiles.map(mapProfileRowToAdminReview) as AdminReviewItem[])
      : [],
    auth: {
      userId: currentProfile.id,
      email: currentProfile.email,
      phone: currentProfile.phone,
      role: currentProfile.role,
      verificationStatus:
        currentIsAdmin || currentProfile.is_verified ? "verified" : "pending",
      fullName: currentProfile.full_name,
      isAuthenticated: true,
      authError: null,
    },
    authBootstrapComplete: true,
  });
}

export async function bootstrapUniversitySession() {
  if (!hasSupabaseConfig()) {
    useUniRideStore.setState({ authBootstrapComplete: true });
    return;
  }

  const { data, error } = await supabase.auth.getSession();
  const user = data?.session?.user;

  if (error || !user) {
    useUniRideStore.setState({
      auth: emptyAuthState,
      currentProfile: null,
      profiles: [],
      vehicles: [],
      trips: [],
      bookings: [],
      messages: [],
      notifications: [],
      emergencyAlerts: [],
      adminReviews: [],
      authBootstrapComplete: true,
    });
    return;
  }

  const { data: profileData, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profileData) {
    await loadDatabaseSnapshot(profileFromUserMetadata(user));
    return;
  }

  await loadDatabaseSnapshot({
    ...(profileData as Profile),
    is_admin:
      Boolean((profileData as Profile).is_admin) ||
      (profileData as Profile).role === "admin",
  });
}

export async function loginUniversityMember(email: string, password: string) {
  if (hasSupabaseConfig()) {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      return { ok: false, error: error.message };
    }

    await bootstrapUniversitySession();
    return { ok: true };
  }

  const ok = await useUniRideStore.getState().actions.login(email, password);
  return ok
    ? { ok: true }
    : {
        ok: false,
        error: useUniRideStore.getState().auth.authError ?? "Login failed",
      };
}

export async function registerUniversityMember(input: RegisterInput) {
  if (hasSupabaseConfig()) {
    const { data, error: authError } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          full_name: input.fullName,
          phone: input.phone,
          role: input.role,
          university_id_image: input.universityIdImage,
          driver_license_image: input.driverLicenseImage ?? null,
        },
      },
    });

    if (authError) {
      return { ok: false, error: authError.message };
    }

    const user = data?.user ?? (await supabase.auth.getUser()).data.user;
    if (!user) {
      return { ok: false, error: "Unable to retrieve created user." };
    }

    const session =
      data.session ?? (await supabase.auth.getSession()).data.session;

    if (session?.user?.id) {
      // RLS: do NOT perform a client-side upsert here. The DB should have
      // a trigger (handle_new_user) or a server-side function to create
      // the `profiles` row when a new auth user is created. Attempting to
      // upsert from the client can violate row-level security policies.
      //
      // Refresh local session/profile state. If the DB trigger is not
      // present the app will fall back to using auth metadata as the
      // temporary profile until an admin approves the account.
      await bootstrapUniversitySession();
      return { ok: true };
    }

    return { ok: true };
  }

  const ok = await useUniRideStore.getState().actions.register(input);
  return ok ? { ok: true } : { ok: false, error: "Unable to register user" };
}

export function signOutMember() {
  useUniRideStore.getState().actions.logout();
}

export function verifyUniversityMember(profileId: string, isVerified = true) {
  useUniRideStore.getState().actions.verifyProfile(profileId, isVerified);
}
