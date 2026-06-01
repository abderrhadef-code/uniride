import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Card, Text, TextInput } from "react-native-paper";

import { AppScreen } from "@/components/app-screen";
import { PickupMap } from "@/components/pickup-map";
import { SectionTitle } from "@/components/section-title";
import { universityBrand } from "@/constants/uniride";
import { t } from "@/lib/i18n";
import { useCurrentProfile, useUniRideStore } from "@/store/use-uniride-store";

export function SosScreen({ tripId }: { tripId?: string }) {
  const router = useRouter();
  const profile = useCurrentProfile();
  const selectedTripId = useUniRideStore((state) => state.selectedTripId);
  const trips = useUniRideStore((state) => state.trips);
  const language = useUniRideStore((state) => state.language);
  const trip = trips.find((item) => item.id === (tripId ?? selectedTripId));
  const [notes, setNotes] = useState("");

  const sendAlert = () => {
    if (!profile) {
      return;
    }

    const current = trip?.coordinates.liveDriver ??
      trip?.coordinates.pickup ?? { latitude: 36.9, longitude: 7.76 };
    useUniRideStore.getState().actions.createEmergencyAlert({
      trip_id: trip?.id ?? "no-trip",
      user_id: profile.id,
      latitude: current.latitude,
      longitude: current.longitude,
      notes,
    });
    router.push("/notifications");
  };

  return (
    <AppScreen
      title={t(language, "sos.title")}
      subtitle={t(language, "sos.subtitle")}
    >
      <Card style={styles.card}>
        <Card.Content style={styles.content}>
          <SectionTitle title={t(language, "sos.buttonTitle")} />
          <Text variant="bodyMedium" style={styles.body}>
            {t(language, "sos.body")}
          </Text>
          <TextInput
            mode="outlined"
            label={t(language, "sos.notes")}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={4}
          />
          <Button
            mode="contained"
            onPress={sendAlert}
            buttonColor={universityBrand.danger}
            style={styles.sosButton}
          >
            {t(language, "sos.send")}
          </Button>
        </Card.Content>
      </Card>

      {trip ? (
        <PickupMap
          pickup={trip.coordinates.pickup}
          destination={trip.coordinates.destination}
          liveDriver={trip.coordinates.liveDriver}
        />
      ) : null}
      <View style={styles.actions}>
        <Button mode="outlined" onPress={() => router.push("/notifications")}>
          {t(language, "sos.viewAlerts")}
        </Button>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 28,
    backgroundColor: "#FFFFFF",
  },
  content: {
    gap: 14,
  },
  body: {
    color: "#5E7193",
  },
  sosButton: {
    marginTop: 4,
  },
  actions: {
    gap: 10,
  },
});
