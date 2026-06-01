import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Card, Text } from "react-native-paper";

import { AppScreen } from "@/components/app-screen";
import { SectionTitle } from "@/components/section-title";
import { universityBrand } from "@/constants/uniride";
import { t } from "@/lib/i18n";
import {
    useAppActions,
    useCurrentProfile, useUniRideStore
} from "@/store/use-uniride-store";

export function VerificationPendingScreen() {
  const router = useRouter();
  const auth = useUniRideStore((state) => state.auth);
  const profile = useCurrentProfile();
  const actions = useAppActions();

  useEffect(() => {
    if (profile?.is_verified) {
      actions.syncCurrentVerification();
    }
  }, [actions, profile?.is_verified]);

  useEffect(() => {
    if (auth.isAuthenticated && auth.verificationStatus === "verified") {
      router.replace("/");
    }
  }, [auth.isAuthenticated, auth.verificationStatus, router]);

  const language = useUniRideStore((s) => s.language);

  return (
    <AppScreen
      title={t(language, "verification.title")}
      subtitle={t(language, "verification.subtitle")}
    >
      <Card style={styles.card} mode="elevated">
        <Card.Content style={styles.content}>
          <View style={styles.statusBadge}>
            <Text variant="labelLarge" style={styles.statusText}>
              {t(language, "verification.pendingApproval")}
            </Text>
          </View>
          <Text variant="bodyMedium" style={styles.body}>
            {t(language, "verification.body")}
          </Text>
          {profile?.university_id_image ? (
            <Image
              source={{ uri: profile.university_id_image }}
              style={styles.preview}
              contentFit="cover"
            />
          ) : null}
          <SectionTitle title={t(language, "verification.next")} />
          <Text variant="bodyMedium" style={styles.body}>
            {t(language, "verification.step1")}
          </Text>
          <Text variant="bodyMedium" style={styles.body}>
            {t(language, "verification.step2")}
          </Text>
          <Text variant="bodyMedium" style={styles.body}>
            {t(language, "verification.step3")}
          </Text>
        </Card.Content>
        <Card.Actions style={styles.actions}>
          <Button
            mode="outlined"
            onPress={() => actions.syncCurrentVerification()}
          >
            {t(language, "verification.refresh")}
          </Button>
          <Button mode="text" onPress={() => router.replace("/login")}>
            {t(language, "verification.signOut")}
          </Button>
        </Card.Actions>
      </Card>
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
  statusBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(244, 165, 28, 0.18)",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  statusText: {
    color: universityBrand.warning,
    fontWeight: "800",
  },
  body: {
    color: "#5C6E8A",
    lineHeight: 22,
  },
  preview: {
    width: "100%",
    height: 180,
    borderRadius: 20,
  },
  actions: {
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
});
