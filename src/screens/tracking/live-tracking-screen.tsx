import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Card, Snackbar, Text } from "react-native-paper";

import { AppScreen } from "@/components/app-screen";
import { PickupMap } from "@/components/pickup-map";
import { SectionTitle } from "@/components/section-title";
import { universityBrand } from "@/constants/uniride";
import { useLocationTracker } from "@/hooks/use-location-tracker";
import { t } from "@/lib/i18n";
import { notifyAdminAccounts, updateDriverLocation } from "@/services";
import { useCurrentProfile, useUniRideStore } from "@/store/use-uniride-store";

function hasDifferentCoordinates(
  first: { latitude: number; longitude: number } | null | undefined,
  second: { latitude: number; longitude: number } | null | undefined,
) {
  if (!first || !second) {
    return true;
  }

  return (
    first.latitude !== second.latitude || first.longitude !== second.longitude
  );
}

export function LiveTrackingScreen({ tripId }: { tripId: string }) {
  const profile = useCurrentProfile();
  const trip = useUniRideStore((state) =>
    state.trips.find((item) => item.id === tripId),
  );
  const language = useUniRideStore((state) => state.language);
  const isDriverView = profile?.id === trip?.driver_id;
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
  const { location, permissionGranted, errorMessage } = useLocationTracker(
    Boolean(trip),
  );

  useEffect(() => {
    if (!trip || !profile || profile.id !== trip.driver_id || !location) {
      return;
    }

    if (!hasDifferentCoordinates(location, trip.coordinates.liveDriver)) {
      return;
    }

    updateDriverLocation(trip.id, location);
  }, [location, profile, trip]);

  const onPassengerSos = async () => {
    if (!profile || !trip) {
      return;
    }

    setSendingSos(true);
    try {
      const result = await notifyAdminAccounts(
        t(language, "tripDetails.sosAdminTitle"),
        t(language, "tripDetails.sosAdminBody", {
          name: profile.full_name,
          destination: trip.destination,
          count: passengerCount,
        }),
      );

      if (!result.ok) {
        setSosMessage(result.error ?? t(language, "tripDetails.sosFailed"));
        return;
      }

      setSosMessage(t(language, "tripDetails.sosSent"));
    } finally {
      setSendingSos(false);
    }
  };

  if (!trip) {
    return <AppScreen title="Live tracking" subtitle="Trip not found." />;
  }

  return (
    <AppScreen
      title="Live tracking"
      subtitle="View the driver position and pickup point in real time."
    >
      <Card style={styles.card}>
        <Card.Content style={styles.content}>
          <SectionTitle title="Trip status" />
          <Text variant="bodyMedium">
            {trip.pickup_point} → {trip.destination}
          </Text>
          <Text variant="bodyMedium">Driver: {trip.driver_name}</Text>
          <Text variant="bodyMedium">
            Permission: {permissionGranted ? "Granted" : "Not granted"}
          </Text>
          {errorMessage ? (
            <Text variant="bodyMedium" style={styles.error}>
              {errorMessage}
            </Text>
          ) : null}
        </Card.Content>
      </Card>

      <PickupMap
        pickup={trip.coordinates.pickup}
        destination={trip.coordinates.destination}
        liveDriver={location ?? trip.coordinates.liveDriver}
      />

      <View style={styles.actions}>
        {isDriverView ? (
          <>
            <Button
              mode="contained"
              onPress={() =>
                location && updateDriverLocation(trip.id, location)
              }
              buttonColor={universityBrand.primary}
            >
              Share my location
            </Button>
            <Button
              mode="outlined"
              onPress={() =>
                updateDriverLocation(trip.id, trip.coordinates.pickup)
              }
            >
              Reset marker
            </Button>
          </>
        ) : (
          <Button
            mode="contained"
            onPress={onPassengerSos}
            loading={sendingSos}
            buttonColor={universityBrand.danger}
          >
            {t(language, "tripDetails.sosButton")}
          </Button>
        )}
      </View>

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
  error: {
    color: universityBrand.danger,
  },
  actions: {
    gap: 10,
  },
});
