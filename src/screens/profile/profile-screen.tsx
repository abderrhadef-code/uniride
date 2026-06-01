import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Avatar, Button, Card, List, Menu, Text } from "react-native-paper";

import { AppScreen } from "@/components/app-screen";
import { SectionTitle } from "@/components/section-title";
import { universityBrand } from "@/constants/uniride";
import { t } from "@/lib/i18n";
import { signOutMember } from "@/services";
import { useCurrentProfile, useUniRideStore } from "@/store/use-uniride-store";
import { initialsFromName } from "@/utils/formatters";

export function ProfileScreen() {
  const router = useRouter();
  const profile = useCurrentProfile();
  const allVehicles = useUniRideStore((state) => state.vehicles);
  const userId = useUniRideStore((state) => state.auth.userId);
  const language = useUniRideStore((state) => state.language);
  const setLanguage = useUniRideStore((state) => state.actions.setLanguage);
  const role = profile?.role;
  const isAdmin = Boolean(profile?.is_admin || profile?.role === "admin");
  const isDriver = role === "driver";
  const [languageMenuVisible, setLanguageMenuVisible] = useState(false);

  const vehicles = useMemo(
    () => allVehicles.filter((vehicle) => vehicle.driver_id === userId),
    [allVehicles, userId],
  );

  return (
    <AppScreen
      title={t(language, "profile.title")}
      subtitle={t(language, "profile.subtitle")}
    >
      <Card style={styles.card}>
        <Card.Content style={styles.header}>
          <Avatar.Text
            label={initialsFromName(profile?.full_name ?? "UniRide")}
            size={72}
            style={styles.avatar}
            color={universityBrand.primaryDark}
          />
          <View style={styles.meta}>
            <Text variant="headlineSmall" style={styles.name}>
              {profile?.full_name ?? t(language, "profile.member")}
            </Text>
            <Text variant="bodyMedium">{profile?.email}</Text>
            <Text variant="bodyMedium">{profile?.phone}</Text>
            <Text variant="bodyMedium">
              {t(language, "profile.role", { role: profile?.role ?? "-" })}
            </Text>
            {isDriver && !isAdmin ? (
              <Text variant="bodyMedium">
                {t(language, "profile.rating", {
                  rating: profile?.rating?.toFixed(1) ?? "0.0",
                })}
              </Text>
            ) : null}
          </View>
        </Card.Content>
      </Card>

      {isDriver ? (
        <Card style={styles.card}>
          <Card.Content style={styles.content}>
            <SectionTitle title={t(language, "profile.vehicle")} />
            {vehicles.length > 0 ? (
              vehicles.map((vehicle) => (
                <List.Item
                  key={vehicle.id}
                  title={vehicle.car_model}
                  description={vehicle.license_plate}
                  left={(props) => <List.Icon {...props} icon="car" />}
                />
              ))
            ) : (
              <Text variant="bodyMedium">
                {t(language, "profile.noVehicle")}
              </Text>
            )}
          </Card.Content>
        </Card>
      ) : null}

      <Card style={styles.card}>
        <Card.Content style={styles.content}>
          <SectionTitle title={t(language, "profile.language")} />
          <Menu
            visible={languageMenuVisible}
            onDismiss={() => setLanguageMenuVisible(false)}
            anchor={
              <Button
                mode="outlined"
                onPress={() => setLanguageMenuVisible(true)}
                icon="translate"
                style={styles.languageButton}
              >
                {language === "fr"
                  ? t(language, "language.fr")
                  : t(language, "language.en")}
              </Button>
            }
          >
            <Menu.Item
              title={t(language, "language.fr")}
              onPress={() => {
                setLanguage("fr");
                setLanguageMenuVisible(false);
              }}
            />
            <Menu.Item
              title={t(language, "language.en")}
              onPress={() => {
                setLanguage("en");
                setLanguageMenuVisible(false);
              }}
            />
          </Menu>
        </Card.Content>
      </Card>

      <View style={styles.actions}>
        <Button
          mode="contained"
          onPress={() => router.push("/notifications")}
          buttonColor={universityBrand.primary}
        >
          {t(language, "profile.notifications")}
        </Button>
        {isDriver ? (
          <Button
            mode="outlined"
            onPress={() => router.push("/driver-dashboard")}
          >
            {t(language, "profile.driverDashboard")}
          </Button>
        ) : null}
        {isAdmin ? (
          <Button mode="outlined" onPress={() => router.push("/admin")}>
            {t(language, "profile.adminDashboard")}
          </Button>
        ) : null}
        <Button
          mode="text"
          textColor={universityBrand.danger}
          onPress={() => {
            signOutMember();
            router.replace("/login");
          }}
        >
          {t(language, "profile.logout")}
        </Button>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    gap: 16,
    alignItems: "center",
  },
  avatar: {
    backgroundColor: "#EAF1FF",
  },
  meta: {
    flex: 1,
    gap: 4,
  },
  name: {
    color: universityBrand.primaryDark,
    fontWeight: "900",
  },
  content: {
    gap: 8,
  },
  actions: {
    gap: 10,
  },
  languageButton: {
    alignSelf: "flex-start",
  },
});
