import { useMemo, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Button, Card, Text } from "react-native-paper";

import { AppScreen } from "@/components/app-screen";
import { SectionTitle } from "@/components/section-title";
import { universityBrand } from "@/constants/uniride";
import { t } from "@/lib/i18n";
import { respondBooking } from "@/services";
import { useUniRideStore } from "@/store/use-uniride-store";

export function BookingRequestsScreen({ tripId }: { tripId?: string }) {
  const userId = useUniRideStore((state) => state.auth.userId);
  const trips = useUniRideStore((state) => state.trips);
  const bookings = useUniRideStore((state) => state.bookings);
  const passengers = useUniRideStore((state) => state.profiles);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const language = useUniRideStore((s) => s.language);

  const driverTrips = useMemo(
    () => trips.filter((trip) => trip.driver_id === userId),
    [trips, userId],
  );

  const activeDriverTrips = useMemo(
    () =>
      tripId ? driverTrips.filter((trip) => trip.id === tripId) : driverTrips,
    [driverTrips, tripId],
  );

  const pendingBookings = useMemo(
    () =>
      bookings.filter((booking) =>
        activeDriverTrips.some((trip) => trip.id === booking.trip_id),
      ),
    [activeDriverTrips, bookings],
  );

  const handleRespond = async (
    bookingId: string,
    status: "accepted" | "rejected",
  ) => {
    setProcessingId(bookingId);
    const result = await respondBooking(bookingId, status);
    setProcessingId(null);

    if (!result.ok) {
      Alert.alert(
        t(language, "bookingRequests.errorTitle"),
        result.error ||
          t(language, "bookingRequests.errorBody", { action: status }),
      );
    } else {
      Alert.alert(
        t(language, "bookingRequests.successTitle"),
        t(language, "bookingRequests.successBody", { action: status }),
      );
    }
  };

  return (
    <AppScreen
      title={t(language, "bookingRequests.title")}
      subtitle={t(language, "bookingRequests.subtitle")}
    >
      <SectionTitle
        title={t(language, "bookingRequests.pending")}
        action={t(language, "bookingRequests.total", {
          count: pendingBookings.length,
        })}
      />
      <View style={styles.list}>
        {pendingBookings.map((booking) => {
          const passenger = passengers.find(
            (item) => item.id === booking.passenger_id,
          );
          const trip = driverTrips.find((item) => item.id === booking.trip_id);
          const isProcessing = processingId === booking.id;
          const statusLabel = booking.booking_status.toUpperCase();
          const isAccepted = booking.booking_status === "accepted";
          const isRejected = booking.booking_status === "rejected";
          const isCancelled = booking.booking_status === "cancelled";
          const canAct = booking.booking_status === "pending";

          return (
            <Card key={booking.id} style={styles.card}>
              <Card.Content style={styles.content}>
                <Text variant="labelSmall" style={styles.requesterLabel}>
                  {t(language, "bookingRequests.requester")}
                </Text>
                <Text variant="titleMedium" style={styles.requesterName}>
                  {passenger?.full_name ?? booking.passenger_name}
                </Text>
                <Text variant="bodyMedium">
                  {t(language, "bookingRequests.trip", {
                    pickup: trip?.pickup_point ?? t(language, "common.unknown"),
                    destination:
                      trip?.destination ?? t(language, "common.unknown"),
                  })}
                </Text>
                <View
                  style={[
                    styles.statusBadge,
                    isAccepted && styles.acceptedBadge,
                    isRejected && styles.rejectedBadge,
                    isCancelled && styles.cancelledBadge,
                  ]}
                >
                  <Text
                    variant="labelSmall"
                    style={[
                      styles.statusText,
                      isAccepted && styles.acceptedText,
                      isRejected && styles.rejectedText,
                      isCancelled && styles.cancelledText,
                    ]}
                  >
                    {statusLabel}
                  </Text>
                </View>
              </Card.Content>
              <Card.Actions style={styles.actions}>
                {canAct ? (
                  <View style={styles.actionButtons}>
                    <Button
                      mode="outlined"
                      onPress={() => handleRespond(booking.id, "rejected")}
                      disabled={isProcessing}
                    >
                      {t(language, "bookingRequests.reject")}
                    </Button>
                    <Button
                      mode="contained"
                      onPress={() => handleRespond(booking.id, "accepted")}
                      disabled={isProcessing}
                      buttonColor={universityBrand.primary}
                    >
                      {isProcessing
                        ? t(language, "bookingRequests.processing")
                        : t(language, "bookingRequests.accept")}
                    </Button>
                  </View>
                ) : isAccepted ? (
                  <Button mode="outlined" disabled>
                    {t(language, "bookingRequests.accepted")}
                  </Button>
                ) : (
                  <Button mode="outlined" disabled>
                    {statusLabel}
                  </Button>
                )}
              </Card.Actions>
            </Card>
          );
        })}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 14,
  },
  card: {
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
  },
  content: {
    gap: 8,
  },
  requesterLabel: {
    color: "#64748B",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    fontWeight: "700",
  },
  requesterName: {
    color: universityBrand.primaryDark,
    fontWeight: "700",
  },
  statusBadge: {
    alignSelf: "flex-start",
    marginTop: 4,
    borderRadius: 999,
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  acceptedBadge: {
    backgroundColor: "#DCFCE7",
  },
  rejectedBadge: {
    backgroundColor: "#FEE2E2",
  },
  cancelledBadge: {
    backgroundColor: "#E5E7EB",
  },
  statusText: {
    color: "#92400E",
    fontWeight: "700",
  },
  acceptedText: {
    color: "#166534",
  },
  rejectedText: {
    color: "#991B1B",
  },
  cancelledText: {
    color: "#374151",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  actionButtons: {
    flexDirection: "row",
    gap: 8,
  },
});
