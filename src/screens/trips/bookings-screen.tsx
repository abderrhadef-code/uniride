import { useMemo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Card, Chip, Text } from "react-native-paper";

import { AppScreen } from "@/components/app-screen";
import { SectionTitle } from "@/components/section-title";
import { t } from "@/lib/i18n";
import { useCurrentProfile, useUniRideStore } from "@/store/use-uniride-store";
import type { Booking, Trip } from "@/types/domain";
import { formatBookingDate, formatBookingHour } from "@/utils/formatters";

export function BookingsScreen() {
  const profile = useCurrentProfile();
  const bookings = useUniRideStore((state) => state.bookings);
  const trips = useUniRideStore((state) => state.trips);
  const language = useUniRideStore((s) => s.language);

  const myBookings = useMemo(() => {
    if (!profile) {
      return [] as (Booking & { trip?: Trip })[];
    }

    return bookings
      .filter((booking) => booking.passenger_id === profile.id)
      .map((booking) => ({
        ...booking,
        trip: trips.find((trip) => trip.id === booking.trip_id),
      }))
      .sort(
        (left, right) =>
          new Date(right.created_at).getTime() -
          new Date(left.created_at).getTime(),
      );
  }, [bookings, profile, trips]);

  return (
    <AppScreen
      title={t(language, "bookings.title")}
      subtitle={t(language, "bookings.subtitle")}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <SectionTitle
          title={t(language, "bookings.recent")}
          action={t(language, "bookings.total", { count: myBookings.length })}
        />
        <View style={styles.list}>
          {myBookings.length ? (
            myBookings.map((booking) => {
              const departureTime =
                booking.trip?.departure_time ?? booking.created_at;

              return (
                <Card key={booking.id} style={styles.card}>
                  <Card.Content style={styles.contentBlock}>
                    <Text variant="titleMedium">
                      {booking.trip?.pickup_point ??
                        t(language, "bookings.tripUnavailable")}
                    </Text>
                    <Text variant="bodyMedium">
                      {t(language, "bookings.to", {
                        destination:
                          booking.trip?.destination ??
                          t(language, "common.unknown"),
                      })}
                    </Text>
                    <View style={styles.datetimeRow}>
                      <Text variant="bodyMedium">
                        {t(language, "bookings.date")}:{" "}
                        {formatBookingDate(departureTime)}
                      </Text>
                      <Text variant="bodyMedium">
                        {t(language, "bookings.hour")}:{" "}
                        {formatBookingHour(departureTime)}
                      </Text>
                    </View>
                    <Chip mode="outlined">{booking.booking_status}</Chip>
                  </Card.Content>
                </Card>
              );
            })
          ) : (
            <Card style={styles.card}>
              <Card.Content style={styles.emptyState}>
                <Text variant="titleMedium">
                  {t(language, "bookings.emptyTitle")}
                </Text>
                <Text variant="bodyMedium">
                  {t(language, "bookings.emptyBody")}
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
  datetimeRow: {
    gap: 4,
  },
  emptyState: {
    gap: 8,
  },
});
