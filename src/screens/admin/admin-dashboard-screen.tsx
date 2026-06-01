import { Image } from "expo-image";
import { useCallback, useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { Button, Card, Text } from "react-native-paper";

import { AppScreen } from "@/components/app-screen";
import { DashboardStat } from "@/components/dashboard-stat";
import { SectionTitle } from "@/components/section-title";
import { universityBrand } from "@/constants/uniride";
import { t } from "@/lib/i18n";
import {
    approveUser,
    deleteTrip,
    listPendingUsers,
    rejectUser,
    suspendUser,
} from "@/services";
import { useUniRideStore } from "@/store/use-uniride-store";
import type { AdminReviewItem } from "@/types/domain";

export function AdminDashboardScreen() {
  const language = useUniRideStore((state) => state.language);
  const profiles = useUniRideStore((state) => state.profiles);
  const trips = useUniRideStore((state) => state.trips);
  const bookings = useUniRideStore((state) => state.bookings);
  const messages = useUniRideStore((state) => state.messages);
  const notifications = useUniRideStore((state) => state.notifications);
  const emergencyAlerts = useUniRideStore((state) => state.emergencyAlerts);
  const vehicles = useUniRideStore((state) => state.vehicles);
  const [pendingUsers, setPendingUsers] = useState<AdminReviewItem[]>([]);
  const [deletingTripId, setDeletingTripId] = useState<string | null>(null);

  const verifiedUsers = profiles.filter((item) => item.is_verified);
  const pendingCount = pendingUsers.length;

  const refreshPendingUsers = useCallback(async () => {
    try {
      const items = await listPendingUsers();
      setPendingUsers(items);
    } catch (err) {
      console.warn("refreshPendingUsers error:", err);
      setPendingUsers([]);
    }
  }, []);

  useEffect(() => {
    void refreshPendingUsers();
  }, [refreshPendingUsers]);

  const handleReviewAction = async (
    profileId: string,
    action: (profileId: string) => Promise<{ ok: boolean; error?: string }>,
    failureTitle: string,
  ) => {
    const result = await action(profileId);

    if (!result.ok) {
      Alert.alert(failureTitle, result.error ?? t(language, "common.error"));
      return;
    }

    await refreshPendingUsers();
  };

  const confirmDeleteTrip = (tripId: string) => {
    Alert.alert(
      t(language, "admin.deleteTripTitle"),
      t(language, "admin.deleteTripBody"),
      [
        { text: t(language, "common.cancel"), style: "cancel" },
        {
          text: t(language, "admin.delete"),
          style: "destructive",
          onPress: () => {
            void handleDeleteTrip(tripId);
          },
        },
      ],
    );
  };

  const handleDeleteTrip = async (tripId: string) => {
    setDeletingTripId(tripId);
    const result = await deleteTrip(tripId);
    setDeletingTripId(null);

    if (!result.ok) {
      Alert.alert(
        t(language, "admin.deleteFailed"),
        result.error ?? t(language, "admin.deleteFailedBody"),
      );
      return;
    }

    Alert.alert(
      t(language, "admin.tripDeleted"),
      t(language, "admin.tripDeletedBody"),
    );
  };

  return (
    <AppScreen
      title={t(language, "admin.title")}
      subtitle={t(language, "admin.subtitle")}
    >
      <ScrollView contentContainerStyle={styles.contentContainer}>
        <View style={styles.row}>
          <DashboardStat
            label={t(language, "admin.users")}
            value={`${profiles.length}`}
          />
          <DashboardStat
            label={t(language, "admin.verified")}
            value={`${verifiedUsers.length}`}
          />
        </View>
        <View style={styles.row}>
          <DashboardStat
            label={t(language, "admin.trips")}
            value={`${trips.length}`}
          />
          <DashboardStat
            label={t(language, "admin.bookings")}
            value={`${bookings.length}`}
          />
        </View>
        <View style={styles.row}>
          <DashboardStat
            label={t(language, "admin.messages")}
            value={`${messages.length}`}
          />
          <DashboardStat
            label={t(language, "admin.notifications")}
            value={`${notifications.length}`}
          />
        </View>
        <View style={styles.row}>
          <DashboardStat
            label={t(language, "admin.alerts")}
            value={`${emergencyAlerts.length}`}
          />
          <DashboardStat
            label={t(language, "admin.vehicles")}
            value={`${vehicles.length}`}
          />
        </View>

        <SectionTitle
          title={t(language, "admin.pendingApprovals")}
          action={t(language, "admin.waiting", { count: pendingCount })}
        />

        <View style={styles.list}>
          {pendingUsers.map((profile) => (
            <Card key={profile.id} style={styles.card}>
              <Card.Content style={styles.content}>
                <Text variant="titleMedium">{profile.full_name}</Text>
                <Text variant="bodyMedium">{profile.email}</Text>
                <Text variant="bodyMedium">{profile.role}</Text>
                {profile.documentPreview ? (
                  <Image
                    source={{ uri: profile.documentPreview }}
                    style={styles.preview}
                    contentFit="cover"
                  />
                ) : null}
              </Card.Content>
              <Card.Actions style={styles.actions}>
                <Button
                  mode="outlined"
                  onPress={() => {
                    void handleReviewAction(
                      profile.id,
                      rejectUser,
                      t(language, "admin.reject"),
                    );
                  }}
                >
                  {t(language, "admin.reject")}
                </Button>
                <Button
                  mode="outlined"
                  onPress={() => {
                    void handleReviewAction(
                      profile.id,
                      suspendUser,
                      t(language, "admin.suspend"),
                    );
                  }}
                >
                  {t(language, "admin.suspend")}
                </Button>
                <Button
                  mode="contained"
                  buttonColor={universityBrand.primary}
                  onPress={() => {
                    void handleReviewAction(
                      profile.id,
                      approveUser,
                      t(language, "admin.approve"),
                    );
                  }}
                >
                  {t(language, "admin.approve")}
                </Button>
              </Card.Actions>
            </Card>
          ))}
        </View>

        <Button mode="outlined" onPress={() => void refreshPendingUsers()}>
          {t(language, "admin.refreshApprovals")}
        </Button>

        <SectionTitle
          title={t(language, "admin.recentTrips")}
          action={t(language, "admin.total", { count: trips.length })}
        />

        <View style={styles.list}>
          {trips.slice(0, 5).map((trip) => (
            <Card key={trip.id} style={styles.card}>
              <Card.Content style={styles.content}>
                <Text variant="titleMedium">{trip.pickup_point}</Text>
                <Text variant="bodyMedium">
                  {t(language, "admin.to", { destination: trip.destination })}
                </Text>
                <Text variant="bodyMedium">{trip.departure_time}</Text>
                <Text variant="bodyMedium">
                  {t(language, "admin.seats", {
                    count: trip.available_seats,
                    status: trip.trip_status,
                  })}
                </Text>
              </Card.Content>
              <Card.Actions style={styles.actions}>
                <Button
                  mode="outlined"
                  textColor="#B91C1C"
                  onPress={() => confirmDeleteTrip(trip.id)}
                  disabled={deletingTripId === trip.id}
                >
                  {deletingTripId === trip.id
                    ? t(language, "admin.deleting")
                    : t(language, "admin.deleteTrip")}
                </Button>
              </Card.Actions>
            </Card>
          ))}
        </View>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    gap: 16,
    paddingBottom: 40,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  list: {
    gap: 14,
    paddingBottom: 24,
  },
  card: {
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
  },
  content: {
    gap: 8,
  },
  preview: {
    width: "100%",
    height: 180,
    borderRadius: 18,
  },
  actions: {
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 8,
    flexWrap: "wrap",
  },
});
