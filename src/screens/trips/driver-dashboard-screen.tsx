import { useRouter } from "expo-router";
import { useMemo } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { Button, Card } from "react-native-paper";

import { AppScreen } from "@/components/app-screen";
import { DashboardStat } from "@/components/dashboard-stat";
import { RideCard } from "@/components/ride-card";
import { SectionTitle } from "@/components/section-title";
import { universityBrand } from "@/constants/uniride";
import { t } from "@/lib/i18n";
import { cancelTrip } from "@/services";
import { useCurrentProfile, useUniRideStore } from "@/store/use-uniride-store";

export function DriverDashboardScreen() {
  const router = useRouter();
  const language = useUniRideStore((s) => s.language);
  const profile = useCurrentProfile();
  const allTrips = useUniRideStore((state) => state.trips);
  const allBookings = useUniRideStore((state) => state.bookings);
  const userId = useUniRideStore((state) => state.auth.userId);
  const isDriver = profile?.role === "driver";

  const trips = useMemo(
    () => allTrips.filter((trip) => trip.driver_id === userId),
    [allTrips, userId],
  );

  const bookings = useMemo(
    () =>
      allBookings.filter((booking) =>
        trips.some((trip) => trip.id === booking.trip_id),
      ),
    [allBookings, trips],
  );

  const pendingBookings = bookings.filter(
    (booking) => booking.booking_status === "pending",
  ).length;
  const totalSeats = trips.reduce((sum, trip) => sum + trip.available_seats, 0);

  const canCancelTrip = (trip: (typeof trips)[number]) => {
    const departureTs = new Date(trip.departure_time).getTime();
    return (
      ["scheduled", "active"].includes(trip.trip_status) &&
      Number.isFinite(departureTs) &&
      departureTs > Date.now()
    );
  };

  const handleCancelTrip = (tripId: string) => {
    Alert.alert(
      t(language, "driver.cancelRideTitle"),
      t(language, "driver.cancelRideBody"),
      [
        { text: t(language, "driver.keepRide"), style: "cancel" },
        {
          text: t(language, "driver.cancelRide"),
          style: "destructive",
          onPress: () => {
            void cancelTrip(tripId).then((result) => {
              if (!result.ok) {
                Alert.alert(
                  t(language, "driver.cannotCancel"),
                  result.error ?? t(language, "driver.cannotCancelBody"),
                );
              }
            });
          },
        },
      ],
    );
  };

  return (
    <AppScreen
      title={t(language, "driver.title")}
      subtitle={t(language, "driver.subtitle")}
    >
      <View style={styles.row}>
        <DashboardStat
          label={t(language, "driver.trips")}
          value={`${trips.length}`}
        />
        <DashboardStat
          label={t(language, "driver.pendingRequests")}
          value={`${pendingBookings}`}
        />
        <DashboardStat
          label={t(language, "driver.seatsLeft")}
          value={`${totalSeats}`}
        />
      </View>

      <Button
        mode="contained"
        onPress={() => router.push("/create-trip")}
        buttonColor={universityBrand.primary}
      >
        {t(language, "driver.createTrip")}
      </Button>
      <Button mode="outlined" onPress={() => router.push("/trips-history")}>
        {t(language, "driver.tripsHistory")}
      </Button>

      <ScrollView contentContainerStyle={styles.list}>
        <SectionTitle
          title={t(language, "driver.yourTrips")}
          action={
            isDriver
              ? t(language, "driver.driverOnly")
              : t(language, "driver.allPublished")
          }
        />
        {trips.map((trip) => (
          <Card key={trip.id} style={styles.card}>
            <Card.Content style={styles.cardContent}>
              <RideCard
                trip={trip}
                onPress={() => router.push(`/trip/${trip.id}`)}
                onBook={() => router.push("/booking-requests")}
              />
              <View style={styles.inlineActions}>
                <Button
                  mode="outlined"
                  onPress={() =>
                    router.push(`/booking-requests?tripId=${trip.id}`)
                  }
                >
                  {t(language, "driver.bookings")}
                </Button>
                <Button
                  mode="text"
                  textColor={universityBrand.danger}
                  onPress={() => handleCancelTrip(trip.id)}
                  disabled={!canCancelTrip(trip)}
                >
                  {t(language, "driver.cancel")}
                </Button>
              </View>
            </Card.Content>
          </Card>
        ))}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 10,
  },
  list: {
    gap: 14,
    paddingBottom: 40,
  },
  card: {
    borderRadius: 28,
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
  },
  cardContent: {
    gap: 14,
  },
  inlineActions: {
    flexDirection: "row",
    gap: 10,
    flexWrap: "wrap",
  },
});
