import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Avatar, Button, Card, Chip, Text } from "react-native-paper";

import { AppScreen } from "@/components/app-screen";
import { DashboardStat } from "@/components/dashboard-stat";
import { RideCard } from "@/components/ride-card";
import { RideFilterBar } from "@/components/ride-filter-bar";
import { SectionTitle } from "@/components/section-title";
import { dashboardHighlights, universityBrand } from "@/constants/uniride";
import { hasSupabaseConfig } from "@/lib/env";
import { t } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import { requestSeat } from "@/services";
import {
    useAppActions,
    useCurrentProfile,
    useUniRideStore,
} from "@/store/use-uniride-store";
import { formatShortTime } from "@/utils/formatters";

type HomeHighlight = {
  label: string;
  value: string;
};

export function HomeScreen() {
  const router = useRouter();
  const profile = useCurrentProfile();
  const trips = useUniRideStore((state) => state.trips);
  const profiles = useUniRideStore((state) => state.profiles);
  const notifications = useUniRideStore((state) => state.notifications);
  const filters = useUniRideStore((state) => state.rideFilters);
  const userId = useUniRideStore((state) => state.auth.userId);
  const language = useUniRideStore((state) => state.language);
  const actions = useAppActions();
  const [dashboardStats, setDashboardStats] =
    useState<HomeHighlight[]>(dashboardHighlights);

  const unreadNotificationCount = useMemo(
    () =>
      notifications.filter(
        (notification) =>
          notification.user_id === userId &&
          notification.read_status === "unread",
      ).length,
    [notifications, userId],
  );

  const expiredTripIds = useMemo(
    () =>
      trips
        .filter((trip) => {
          const departureTs = new Date(trip.departure_time).getTime();
          return (
            ["scheduled", "active"].includes(trip.trip_status) &&
            Number.isFinite(departureTs) &&
            departureTs <= Date.now()
          );
        })
        .map((trip) => trip.id),
    [trips],
  );

  useEffect(() => {
    if (expiredTripIds.length === 0) {
      return;
    }

    // Keep UI consistent immediately by closing expired trips locally.
    expiredTripIds.forEach((tripId) => {
      actions.updateTrip(tripId, { trip_status: "completed" });
    });

    if (!hasSupabaseConfig()) {
      return;
    }

    void supabase
      .from("trips")
      .update({ trip_status: "completed" })
      .in("id", expiredTripIds)
      .then(({ error }) => {
        if (error) {
          console.warn(
            "[HomeScreen] Failed to auto-complete past trips:",
            error.message,
          );
        }
      });
  }, [actions, expiredTripIds]);

  useEffect(() => {
    let cancelled = false;

    const loadDashboardStats = async () => {
      if (!hasSupabaseConfig()) {
        const activeTrips = trips.filter((trip) =>
          ["scheduled", "active"].includes(trip.trip_status),
        ).length;
        const verifiedMembers = profiles.filter(
          (item) => item.is_verified,
        ).length;

        if (!cancelled) {
          setDashboardStats([
            {
              label: t(language, "home.liveUsers"),
              value: `${profiles.length}`,
            },
            {
              label: t(language, "home.verifiedMembers"),
              value: `${verifiedMembers}`,
            },
            { label: t(language, "home.activeTrips"), value: `${activeTrips}` },
          ]);
        }

        return;
      }

      const [profilesCount, verifiedCount, activeTripsCount] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("id", { count: "exact", head: true }),
          supabase
            .from("profiles")
            .select("id", { count: "exact", head: true })
            .eq("is_verified", true),
          supabase
            .from("trips")
            .select("id", { count: "exact", head: true })
            .in("trip_status", ["scheduled", "active"]),
        ]);

      if (cancelled) {
        return;
      }

      const activeTripsFallback = trips.filter((trip) =>
        ["scheduled", "active"].includes(trip.trip_status),
      ).length;

      setDashboardStats([
        {
          label: t(language, "home.liveUsers"),
          value: `${profilesCount.count ?? profiles.length}`,
        },
        {
          label: t(language, "home.verifiedMembers"),
          value: `${verifiedCount.count ?? profiles.filter((item) => item.is_verified).length}`,
        },
        {
          label: t(language, "home.activeTrips"),
          value: `${activeTripsCount.count ?? activeTripsFallback}`,
        },
      ]);
    };

    loadDashboardStats().catch(() => {
      if (!cancelled) {
        setDashboardStats([
          { label: t(language, "home.liveUsers"), value: "0" },
          { label: t(language, "home.verifiedMembers"), value: "0" },
          { label: t(language, "home.activeTrips"), value: "0" },
        ]);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [language, profiles, trips]);

  const filteredTrips = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    const pickup = filters.pickupPoint.trim().toLowerCase();
    const destination = filters.destination.trim().toLowerCase();
    const departure = filters.departureTime.trim().toLowerCase();
    const now = Date.now();

    return trips.filter((trip) => {
      const departureTs = new Date(trip.departure_time).getTime();
      const isUpcoming = Number.isFinite(departureTs) && departureTs > now;

      if (!["scheduled", "active"].includes(trip.trip_status) || !isUpcoming) {
        return false;
      }

      if (trip.available_seats <= 0) {
        return false;
      }

      const searchable =
        `${trip.pickup_point} ${trip.destination} ${trip.driver_name}`.toLowerCase();
      const matchesSearch = !search || searchable.includes(search);
      const matchesPickup =
        !pickup || trip.pickup_point.toLowerCase().includes(pickup);
      const matchesDestination =
        !destination || trip.destination.toLowerCase().includes(destination);
      const matchesDeparture =
        !departure ||
        formatShortTime(trip.departure_time).toLowerCase().includes(departure);

      return (
        matchesSearch && matchesPickup && matchesDestination && matchesDeparture
      );
    });
  }, [
    filters.destination,
    filters.departureTime,
    filters.pickupPoint,
    filters.search,
    trips,
  ]);

  const bookTrip = async (tripId: string) => {
    if (!profile) {
      return;
    }

    await requestSeat(tripId, profile.id, profile.full_name);
  };

  return (
    <AppScreen title="UniRide" subtitle={t(language, "home.subtitle")}>
      <Card style={styles.banner} mode="elevated">
        <Card.Content style={styles.bannerContent}>
          <View style={styles.bannerTop}>
            <View style={styles.bannerIntro}>
              <Text
                variant="headlineSmall"
                style={styles.bannerTitle}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {t(language, "home.welcome", {
                  name: profile?.full_name ?? t(language, "common.student"),
                })}
              </Text>
              <Text
                variant="bodyMedium"
                style={styles.bannerText}
                numberOfLines={2}
              >
                {t(language, "home.heroCopy")}
              </Text>
            </View>
            <Avatar.Text
              label={(profile?.full_name ?? "U").slice(0, 2).toUpperCase()}
              style={styles.avatar}
              color={universityBrand.primaryDark}
            />
          </View>
          <View style={styles.badges}>
            <Chip
              icon={profile?.is_verified ? "check-circle" : "clock-outline"}
            >
              {profile?.is_verified
                ? t(language, "home.verifiedMember")
                : t(language, "home.pendingVerification")}
            </Chip>
            <Chip icon="map-marker-radius">{t(language, "home.location")}</Chip>
          </View>
          <View style={styles.dashboardRow}>
            {dashboardStats.map((item) => (
              <DashboardStat
                key={item.label}
                label={item.label}
                value={item.value}
              />
            ))}
          </View>
        </Card.Content>
      </Card>

      <View style={styles.quickActions}>
        {profile?.role === "driver" ? (
          <Button mode="contained" onPress={() => router.push("/create-trip")}>
            {t(language, "home.createTrip")}
          </Button>
        ) : (
          <Button
            mode="contained"
            onPress={() => router.push("/trips-history")}
          >
            {t(language, "home.tripsHistory")}
          </Button>
        )}
        {profile?.role === "driver" ? (
          <Button
            mode="outlined"
            onPress={() => router.push("/driver-dashboard")}
          >
            {t(language, "home.driverDashboard")}
          </Button>
        ) : null}
        <View style={styles.notificationButtonWrap}>
          <Button mode="outlined" onPress={() => router.push("/notifications")}>
            {t(language, "home.notifications")}
          </Button>
          {unreadNotificationCount > 0 ? (
            <View style={styles.notificationBadge}>
              <Text variant="labelSmall" style={styles.notificationBadgeText}>
                {unreadNotificationCount}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {profile?.role !== "driver" ? (
        <>
          <RideFilterBar
            value={filters}
            onChange={actions.setFilters}
            onReset={() =>
              actions.setFilters({
                search: "",
                pickupPoint: "",
                destination: "",
                departureTime: "",
              })
            }
          />

          <View style={styles.sectionSpacing}>
            <SectionTitle
              title={t(language, "home.availableRides")}
              action={t(language, "home.results", {
                count: filteredTrips.length,
              })}
            />
          </View>

          <ScrollView
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          >
            {filteredTrips.map((trip) => (
              <RideCard
                key={trip.id}
                trip={trip}
                onPress={() => router.push(`/trip/${trip.id}`)}
                onBook={() => bookTrip(trip.id)}
              />
            ))}
          </ScrollView>
        </>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: 28,
    backgroundColor: "#FFFFFF",
  },
  bannerContent: {
    gap: 16,
  },
  bannerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    alignItems: "flex-start",
  },
  bannerIntro: {
    flex: 1,
    minWidth: 0,
  },
  bannerTitle: {
    color: universityBrand.primaryDark,
    fontWeight: "900",
  },
  bannerText: {
    color: "#5E7193",
    marginTop: 6,
  },
  avatar: {
    backgroundColor: "#EAF1FF",
    flexShrink: 0,
  },
  badges: {
    flexDirection: "row",
    gap: 10,
    flexWrap: "wrap",
  },
  dashboardRow: {
    flexDirection: "row",
    gap: 10,
  },
  quickActions: {
    flexDirection: "row",
    gap: 10,
    flexWrap: "wrap",
  },
  notificationButtonWrap: {
    position: "relative",
  },
  notificationBadge: {
    position: "absolute",
    top: -6,
    right: -6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: "#E53935",
    alignItems: "center",
    justifyContent: "center",
  },
  notificationBadgeText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 10,
    lineHeight: 12,
  },
  sectionSpacing: {
    marginTop: 6,
  },
  list: {
    gap: 14,
    paddingBottom: 80,
  },
});
