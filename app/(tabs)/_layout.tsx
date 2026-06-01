import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Redirect, Tabs } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { universityBrand } from "@/constants/uniride";
import { t } from "@/lib/i18n";
import { useUniRideStore } from "@/store/use-uniride-store";

export default function TabLayout() {
  const role = useUniRideStore((state) => state.auth.role);
  const isAuthenticated = useUniRideStore(
    (state) => state.auth.isAuthenticated,
  );
  const verificationStatus = useUniRideStore(
    (state) => state.auth.verificationStatus,
  );
  const hasHydrated = useUniRideStore((state) => state.hasHydrated);
  const authBootstrapComplete = useUniRideStore(
    (state) => state.authBootstrapComplete,
  );
  const notifications = useUniRideStore((state) => state.notifications);
  const userId = useUniRideStore((state) => state.auth.userId);
  const language = useUniRideStore((state) => state.language);
  const isDriver = role === "driver";
  const unreadNotificationCount = notifications.filter(
    (notification) =>
      notification.user_id === userId && notification.read_status === "unread",
  ).length;

  if (!hasHydrated || !authBootstrapComplete) {
    return (
      <View style={styles.loadingContainer}>
        <Image
          source={require("../../assets/images/uniride.png")}
          style={styles.logo}
          contentFit="contain"
        />
        <ActivityIndicator size="large" color={universityBrand.primary} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  if (verificationStatus === "pending") {
    return <Redirect href="/verification-pending" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: universityBrand.primary,
        tabBarStyle: {
          borderTopColor: "#D8E4FF",
          backgroundColor: "#FFFFFF",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t(language, "tabs.home"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons
              name="home-variant"
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="create-trip"
        options={{
          href: isDriver ? undefined : null,
          title: t(language, "tabs.create"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="car" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          href: isDriver ? null : undefined,
          title: t(language, "tabs.bookings"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons
              name="ticket-confirmation"
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          href: isDriver ? null : undefined,
          title: t(language, "tabs.alerts"),
          tabBarBadge:
            unreadNotificationCount > 0 ? unreadNotificationCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: "#E53935",
            color: "#FFFFFF",
          },
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons
              name="bell-outline"
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="vehicle"
        options={{
          href: isDriver ? undefined : null,
          title: t(language, "tabs.vehicle"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="car-info" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="driver-dashboard"
        options={{
          href: isDriver ? undefined : null,
          title: t(language, "tabs.dashboard"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons
              name="view-dashboard"
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen name="explore" options={{ href: null }} />
      <Tabs.Screen
        name="profile"
        options={{
          title: t(language, "tabs.profile"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons
              name="account-circle"
              size={size}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    gap: 14,
  },
  logo: {
    width: 96,
    height: 96,
  },
});
