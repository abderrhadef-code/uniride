import { useUniRideStore } from "@/store/use-uniride-store";
import { AdminDashboardScreen } from "../../src/screens";

import { universityBrand } from "@/constants/uniride";
import { Redirect } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";

export default function AdminRoute() {
  const isAuthenticated = useUniRideStore(
    (state) => state.auth.isAuthenticated,
  );
  const role = useUniRideStore((state) => state.auth.role);
  const isAdminProfile = useUniRideStore(
    (state) => state.currentProfile?.is_admin ?? false,
  );
  const hasHydrated = useUniRideStore((state) => state.hasHydrated);
  const authBootstrapComplete = useUniRideStore(
    (state) => state.authBootstrapComplete,
  );

  if (!hasHydrated || !authBootstrapComplete) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={universityBrand.primary} />
      </View>
    );
  }

  const isAdmin = Boolean(role === "admin" || isAdminProfile);

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  if (!isAdmin) {
    return <Redirect href="/" />;
  }

  return <AdminDashboardScreen />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
});
