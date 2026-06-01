import { StyleSheet, View } from "react-native";
import { Chip } from "react-native-paper";

import { universityBrand } from "@/constants/uniride";

export function StatusChip({
  label,
  status,
}: {
  label: string;
  status: "success" | "warning" | "danger" | "neutral";
}) {
  const backgroundColor =
    status === "success"
      ? "rgba(27, 170, 106, 0.14)"
      : status === "warning"
        ? "rgba(244, 165, 28, 0.16)"
        : status === "danger"
          ? "rgba(229, 72, 77, 0.16)"
          : "rgba(20, 86, 209, 0.12)";

  const color =
    status === "success"
      ? universityBrand.success
      : status === "warning"
        ? universityBrand.warning
        : status === "danger"
          ? universityBrand.danger
          : universityBrand.primary;

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <Chip compact textStyle={[styles.label, { color }]} style={styles.chip}>
        {label}
      </Chip>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 999,
    overflow: "hidden",
    alignSelf: "flex-start",
  },
  chip: {
    backgroundColor: "transparent",
  },
  label: {
    fontWeight: "700",
  },
});
