import { Alert, StyleSheet, View } from "react-native";
import { Button, Card, Text } from "react-native-paper";

import { universityBrand } from "@/constants/uniride";
import { t } from "@/lib/i18n";
import { cancelBooking } from "@/services";
import { useCurrentProfile, useUniRideStore } from "@/store/use-uniride-store";
import type { Trip } from "@/types/domain";
import { formatCurrency, formatDepartureTime } from "@/utils/formatters";

export function RideCard({
  trip,
  onPress,
  onBook,
  showDetailsButton = true,
}: {
  trip: Trip;
  onPress?: () => void;
  onBook?: () => void;
  showDetailsButton?: boolean;
}) {
  const vehicle = useUniRideStore((s) =>
    s.vehicles.find((v) => v.driver_id === trip.driver_id),
  );
  const language = useUniRideStore((s) => s.language);
  const currentProfile = useCurrentProfile();
  const currentBooking = useUniRideStore((state) =>
    state.bookings.find(
      (booking) =>
        booking.trip_id === trip.id &&
        booking.passenger_id === currentProfile?.id,
    ),
  );
  const isActiveBooking =
    currentBooking?.booking_status === "pending" ||
    currentBooking?.booking_status === "accepted";
  const canBook =
    Boolean(onBook) &&
    currentProfile?.id !== trip.driver_id &&
    !isActiveBooking;
  const canCancel = Boolean(currentBooking) && isActiveBooking;
  const driverRating = Number(trip.driver_rating ?? 0);
  const displayRating = driverRating > 0 ? driverRating : 5;
  const departureTs = new Date(trip.departure_time).getTime();
  const isDoneTrip =
    trip.trip_status === "completed" ||
    (Number.isFinite(departureTs) &&
      departureTs <= Date.now() &&
      trip.trip_status !== "cancelled");
  const tripStatusLabel =
    trip.trip_status === "cancelled"
      ? t(language, "common.cancelled")
      : isDoneTrip
        ? t(language, "common.done")
        : trip.trip_status === "active"
          ? t(language, "common.active")
          : t(language, "common.scheduled");

  const handleBookPress = () => {
    Alert.alert(
      "Confirm booking",
      "Do you want to request this seat? The booking will appear as pending until the driver responds.",
      [
        { text: "Not now", style: "cancel" },
        {
          text: "Book seat",
          onPress: () => {
            console.debug("[RideCard] booking confirmed, calling onBook");
            void onBook?.();
            console.debug(
              "[RideCard] onBook called, currentBooking should update soon",
            );
          },
        },
      ],
    );
  };

  const handleCancelPress = () => {
    if (!currentBooking) {
      return;
    }

    Alert.alert(
      "Cancel booking",
      "Do you want to cancel this booking request?",
      [
        { text: "Keep booking", style: "cancel" },
        {
          text: "Cancel booking",
          style: "destructive",
          onPress: () => {
            void cancelBooking(currentBooking.id);
          },
        },
      ],
    );
  };
  return (
    <Card style={styles.card} mode="elevated" onPress={onPress}>
      <Card.Cover
        source={{
          uri:
            vehicle?.car_image ??
            trip.car_image ??
            "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200",
        }}
        style={styles.cover}
      />
      <Card.Content style={styles.content}>
        <View style={styles.topRow}>
          <View style={styles.titleBlock}>
            <Text variant="titleMedium" style={styles.title}>
              {trip.pickup_point} → {trip.destination}
            </Text>
            <Text variant="bodySmall" style={styles.meta}>
              {trip.pickup_point} • {formatDepartureTime(trip.departure_time)}
            </Text>
          </View>
          <View style={styles.pricePill}>
            <Text variant="labelMedium" style={styles.price}>
              {formatCurrency(trip.price_per_seat)}
            </Text>
          </View>
        </View>

        <View style={styles.driverRow}>
          <View style={styles.avatarPlaceholder}>
            <Text variant="labelLarge" style={styles.avatarText}>
              {trip.driver_name.slice(0, 2).toUpperCase()}
            </Text>
          </View>
          <View style={styles.driverInfo}>
            <Text variant="titleSmall">{trip.driver_name}</Text>
            <Text variant="bodySmall" style={styles.meta}>
              ★ {displayRating.toFixed(1)} •{" "}
              {trip.car_model ?? "University shuttle"} •{" "}
              {trip.license_plate ?? "Pending"}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.tripStatusBadge,
            trip.trip_status === "cancelled"
              ? styles.cancelledTripBadge
              : isDoneTrip
                ? styles.doneTripBadge
                : trip.trip_status === "active"
                  ? styles.activeTripBadge
                  : styles.scheduledTripBadge,
          ]}
        >
          <Text
            variant="labelSmall"
            style={[
              styles.tripStatusText,
              trip.trip_status === "cancelled"
                ? styles.cancelledTripText
                : isDoneTrip
                  ? styles.doneTripText
                  : trip.trip_status === "active"
                    ? styles.activeTripText
                    : styles.scheduledTripText,
            ]}
          >
            {tripStatusLabel}
          </Text>
        </View>

        {canCancel && (
          <View style={styles.pendingBadge}>
            <Text variant="labelSmall" style={styles.pendingText}>
              {currentBooking?.booking_status.toUpperCase() ?? "PENDING"}
            </Text>
          </View>
        )}
      </Card.Content>
      <View style={styles.actions}>
        {showDetailsButton ? (
          <Button mode="outlined" onPress={onPress}>
            Details
          </Button>
        ) : null}
        {canBook && !canCancel ? (
          <Button
            mode="contained"
            onPress={handleBookPress}
            buttonColor={universityBrand.primary}
          >
            Book seat
          </Button>
        ) : canCancel ? (
          <Button
            mode="outlined"
            onPress={handleCancelPress}
            textColor="#DC2626"
          >
            Cancel booking
          </Button>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
  },
  cover: {
    height: 160,
  },
  content: {
    gap: 14,
    paddingTop: 16,
  },
  topRow: {
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  titleBlock: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontWeight: "800",
    color: universityBrand.primaryDark,
  },
  meta: {
    color: "#64748B",
  },
  pricePill: {
    backgroundColor: "rgba(20, 86, 209, 0.10)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  price: {
    color: universityBrand.primary,
    fontWeight: "800",
  },
  driverRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#EAF1FF",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: universityBrand.primaryDark,
    fontWeight: "800",
  },
  driverInfo: {
    flex: 1,
    gap: 2,
  },
  tripStatusBadge: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  scheduledTripBadge: {
    backgroundColor: "#E0F2FE",
  },
  activeTripBadge: {
    backgroundColor: "#DCFCE7",
  },
  doneTripBadge: {
    backgroundColor: "#E5E7EB",
  },
  cancelledTripBadge: {
    backgroundColor: "#FEE2E2",
  },
  tripStatusText: {
    fontWeight: "700",
  },
  scheduledTripText: {
    color: "#075985",
  },
  activeTripText: {
    color: "#166534",
  },
  doneTripText: {
    color: "#374151",
  },
  cancelledTripText: {
    color: "#991B1B",
  },
  pendingBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#FCD34D",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginTop: 4,
    marginBottom: 12,
  },
  pendingText: {
    color: "#92400E",
    fontWeight: "700",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
});
