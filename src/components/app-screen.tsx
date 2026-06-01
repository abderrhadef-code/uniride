import { PropsWithChildren } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Surface, Text } from "react-native-paper";

import { universityBrand } from "@/constants/uniride";

type AppScreenProps = PropsWithChildren<{
  title?: string;
  subtitle?: string;
  scroll?: boolean;
}>;

export function AppScreen({
  children,
  title,
  subtitle,
  scroll = true,
}: AppScreenProps) {
  const Container = scroll ? ScrollView : View;

  return (
    <Surface style={styles.root}>
      <View style={styles.backdrop} />
      <Container
        style={styles.container}
        contentContainerStyle={scroll ? styles.content : undefined}
      >
        {(title || subtitle) && (
          <View style={styles.header}>
            {title ? (
              <Text variant="headlineMedium" style={styles.title}>
                {title}
              </Text>
            ) : null}
            {subtitle ? (
              <Text variant="bodyMedium" style={styles.subtitle}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        )}
        {children}
      </Container>
    </Surface>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: universityBrand.surface,
  },
  backdrop: {
    position: "absolute",
    top: -100,
    right: -80,
    width: 240,
    height: 240,
    borderRadius: 999,
    backgroundColor: "rgba(44, 196, 255, 0.12)",
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    gap: 16,
    paddingBottom: 40,
  },
  header: {
    gap: 8,
    paddingTop: 8,
    marginBottom: 4,
  },
  title: {
    fontWeight: "800",
    color: universityBrand.primaryDark,
  },
  subtitle: {
    color: "#5E7193",
  },
});
