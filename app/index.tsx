import { Image } from "expo-image";
import { Redirect } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { universityBrand } from "@/constants/uniride";
import { useUniRideStore } from "@/store/use-uniride-store";

export default function Index() {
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

  if (!hasHydrated || !authBootstrapComplete) {
    return (
      <View style={styles.loadingContainer}>
        <Image
          source={require("../assets/images/uniride.png")}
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

  return <Redirect href="/(tabs)" />;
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
