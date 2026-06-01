import { StyleSheet, View } from "react-native";
import { Surface, Text } from "react-native-paper";

import { universityBrand } from "@/constants/uniride";

export function DashboardStat({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <Surface style={styles.card} elevation={1}>
      <View style={styles.inner}>
        <Text variant="titleLarge" style={styles.value}>
          {value}
        </Text>
        <Text variant="labelLarge" style={styles.label}>
          {label}
        </Text>
      </View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
  },
  inner: {
    padding: 16,
    gap: 6,
  },
  value: {
    color: universityBrand.primaryDark,
    fontWeight: "800",
  },
  label: {
    color: "#607091",
  },
});
