import { useMemo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Card, Chip, Text } from "react-native-paper";

import { AppScreen } from "@/components/app-screen";
import { SectionTitle } from "@/components/section-title";
import { t } from "@/lib/i18n";
import { useCurrentProfile, useUniRideStore } from "@/store/use-uniride-store";
import type { Trip } from "@/types/domain";
import { formatBookingDate, formatBookingHour } from "@/utils/formatters";

export function TripsHistoryScreen() {
  const profile = useCurrentProfile();
  const trips = useUniRideStore((state) => state.trips);
  const bookings = useUniRideStore((state) => state.bookings);
  const language = useUniRideStore((s) => s.language);

  const completedTrips = useMemo(() => {
    if (!profile) {
      return [] as Trip[];
    }

    const isHistoricalTrip = (trip: Trip) => {
      if (
        trip.trip_status === "cancelled" ||
        trip.trip_status === "completed"
      ) {
        return true;
      }

      const departureTs = new Date(trip.departure_time).getTime();
      return (
        ["scheduled", "active"].includes(trip.trip_status) &&
        Number.isFinite(departureTs) &&
        departureTs <= Date.now()
      );
    };

    return trips
      .filter(
        (trip) =>
          trip.driver_id === profile.id ||
          bookings.some(
            (booking) =>
              booking.passenger_id === profile.id &&
              booking.trip_id === trip.id &&
              booking.booking_status === "accepted",
          ),
      )
      .filter((trip) => isHistoricalTrip(trip))
      .sort(
        (left, right) =>
          new Date(right.departure_time).getTime() -
          new Date(left.departure_time).getTime(),
      );
  }, [bookings, profile, trips]);

  return (
    <AppScreen
      title={t(language, "tripsHistory.title")}
      subtitle={t(language, "tripsHistory.subtitle")}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <SectionTitle
          title={t(language, "tripsHistory.completed")}
          action={t(language, "tripsHistory.total", {
            count: completedTrips.length,
          })}
        />
        <View style={styles.list}>
          {completedTrips.length ? (
            completedTrips.map((trip) => (
              <Card key={trip.id} style={styles.card}>
                <Card.Content style={styles.contentBlock}>
                  <Text variant="titleMedium">{trip.pickup_point}</Text>
                  <Text variant="bodyMedium">
                    {t(language, "tripsHistory.to", {
                      destination: trip.destination,
                    })}
                  </Text>
                  <Text variant="bodyMedium">
                    {t(language, "bookings.date")}:{" "}
                    {formatBookingDate(trip.departure_time)}
                  </Text>
                  <Text variant="bodyMedium">
                    {t(language, "bookings.hour")}:{" "}
                    {formatBookingHour(trip.departure_time)}
                  </Text>
                  <Chip mode="outlined" textStyle={styles.chipText}>
                    {trip.trip_status === "cancelled"
                      ? t(language, "common.cancelled")
                      : t(language, "common.done")}
                  </Chip>
                </Card.Content>
              </Card>
            ))
          ) : (
            <Card style={styles.card}>
              <Card.Content style={styles.emptyState}>
                <Text variant="titleMedium">
                  {t(language, "tripsHistory.emptyTitle")}
                </Text>
                <Text variant="bodyMedium">
                  {t(language, "tripsHistory.emptyBody")}
                </Text>
              </Card.Content>
            </Card>
          )}
        </View>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingBottom: 40,
  },
  list: {
    gap: 12,
  },
  card: {
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
  },
  contentBlock: {
    gap: 8,
  },
  emptyState: {
    gap: 8,
  },
  chipText: {
    textTransform: "capitalize",
  },
});
