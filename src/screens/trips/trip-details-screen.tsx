import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Card, Snackbar, Text } from "react-native-paper";

import { AppScreen } from "@/components/app-screen";
import { PickupMap } from "@/components/pickup-map";
import { RideCard } from "@/components/ride-card";
import { SectionTitle } from "@/components/section-title";
import { universityBrand } from "@/constants/uniride";
import { t } from "@/lib/i18n";
import { notifyAdminAccounts, requestSeat } from "@/services";
import { useCurrentProfile, useUniRideStore } from "@/store/use-uniride-store";

export function TripDetailsScreen({ tripId }: { tripId: string }) {
  const router = useRouter();
  const profile = useCurrentProfile();
  const language = useUniRideStore((state) => state.language);
  const trip = useUniRideStore((state) =>
    state.trips.find((item) => item.id === tripId),
  );
  const isDriverView = profile?.role === "driver";
  const vehicle = useUniRideStore((s) =>
    s.vehicles.find((v) => v.driver_id === trip?.driver_id),
  );
  const passengerCount = useUniRideStore((state) =>
    Math.max(
      1,
      state.bookings.filter(
        (booking) =>
          booking.trip_id === tripId && booking.booking_status === "accepted",
      ).length + 1,
    ),
  );
  const [sosMessage, setSosMessage] = useState<string | null>(null);
  const [sendingSos, setSendingSos] = useState(false);

  if (!trip) {
    return (
      <AppScreen
        title={t(language, "tripDetails.title")}
        subtitle={t(language, "tripDetails.notFound")}
      >
        <Button mode="contained" onPress={() => router.back()}>
          {t(language, "tripDetails.goBack")}
        </Button>
      </AppScreen>
    );
  }

  const onBook = async () => {
    if (!profile) {
      return;
    }

    await requestSeat(trip.id, profile.id, profile.full_name);
  };

  const onPassengerSos = async () => {
    if (!profile) {
      return;
    }

    setSendingSos(true);
    try {
      const title = t(language, "tripDetails.sosAdminTitle");
      const body = t(language, "tripDetails.sosAdminBody", {
        name: profile.full_name,
        destination: trip.destination,
        count: passengerCount,
      });

      const result = await notifyAdminAccounts(title, body);
      if (!result.ok) {
        setSosMessage(result.error ?? t(language, "tripDetails.sosFailed"));
        return;
      }

      setSosMessage(t(language, "tripDetails.sosSent"));
    } finally {
      setSendingSos(false);
    }
  };

  return (
    <AppScreen
      title={t(language, "tripDetails.title")}
      subtitle={t(language, "tripDetails.subtitle")}
    >
      <RideCard trip={trip} onBook={onBook} showDetailsButton={false} />

      <Card style={styles.card}>
        <Card.Content style={styles.content}>
          <SectionTitle title={t(language, "tripDetails.driverInfo")} />
          <Text variant="bodyMedium">{trip.driver_name}</Text>
          <Text variant="bodyMedium">
            {t(language, "tripDetails.rating", { rating: Number(trip.driver_rating ?? 0).toFixed(1) })}
          </Text>
          <Text variant="bodyMedium">
            {t(language, "tripDetails.vehicle", {
              value:
                vehicle?.car_model ??
                trip.car_model ??
                t(language, "common.universityShuttle"),
            })}
          </Text>
          <Text variant="bodyMedium">
            {t(language, "tripDetails.plate", {
              value:
                vehicle?.license_plate ??
                trip.license_plate ??
                t(language, "common.notAvailable"),
            })}
          </Text>
          <Text variant="bodyMedium">
            {t(language, "tripDetails.seatsAvailable", { count: trip.available_seats })}
          </Text>
        </Card.Content>
      </Card>

      {!isDriverView ? (
        <PickupMap
          pickup={trip.coordinates.pickup}
          destination={trip.coordinates.destination}
          liveDriver={trip.coordinates.liveDriver}
        />
      ) : null}

      {!isDriverView ? (
        <View style={styles.actions}>
          <Button
            mode="contained"
            onPress={onPassengerSos}
            loading={sendingSos}
            buttonColor={universityBrand.danger}
          >
            {t(language, "tripDetails.sosButton")}
          </Button>
          <Button
            mode="outlined"
            onPress={() => router.push(`/live-tracking/${trip.id}`)}
          >
            Live tracking
          </Button>
        </View>
      ) : null}

      <Snackbar
        visible={Boolean(sosMessage)}
        onDismiss={() => setSosMessage(null)}
      >
        {sosMessage}
      </Snackbar>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
  },
  content: {
    gap: 8,
  },
  actions: {
    gap: 10,
  },
});
