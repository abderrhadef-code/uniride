import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Card, Text } from "react-native-paper";

import { AppScreen } from "@/components/app-screen";
import { SectionTitle } from "@/components/section-title";
import { universityBrand } from "@/constants/uniride";
import { t } from "@/lib/i18n";
import { markNotificationRead } from "@/services";
import { useUniRideStore } from "@/store/use-uniride-store";

export function NotificationsScreen() {
  const notifications = useUniRideStore((state) => state.notifications);
  const userId = useUniRideStore((state) => state.auth.userId);
  const language = useUniRideStore((state) => state.language);
  const isAuthenticated = useUniRideStore(
    (state) => state.auth.isAuthenticated,
  );
  const visibleNotifications = useMemo(
    () =>
      notifications.filter((notification) => notification.user_id === userId),
    [notifications, userId],
  );

  return (
    <AppScreen
      title={t(language, "notifications.title")}
      subtitle={t(language, "notifications.subtitle")}
    >
      <SectionTitle
        title={t(language, "notifications.recent")}
        action={t(language, "notifications.items", {
          count: visibleNotifications.length,
        })}
      />
      <View style={styles.list}>
        {visibleNotifications.map((notification) => (
          <Card
            key={notification.id}
            style={[
              styles.card,
              notification.read_status === "unread" ? styles.unread : undefined,
            ]}
          >
            <Card.Content style={styles.content}>
              <Text variant="titleMedium">{notification.title}</Text>
              <Text variant="bodyMedium">{notification.body}</Text>
              <Text variant="labelSmall">{notification.read_status}</Text>
            </Card.Content>
            <Card.Actions>
              <Button
                mode="text"
                onPress={() => markNotificationRead(notification.id)}
              >
                {t(language, "notifications.markRead")}
              </Button>
            </Card.Actions>
          </Card>
        ))}
        {!isAuthenticated ? (
          <Text variant="bodyMedium">
            {t(language, "notifications.signInPrompt")}
          </Text>
        ) : null}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 12,
  },
  card: {
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
  },
  unread: {
    borderWidth: 1,
    borderColor: universityBrand.primary,
  },
  content: {
    gap: 6,
  },
});
