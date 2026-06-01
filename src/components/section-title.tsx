import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { universityBrand } from "@/constants/uniride";

export function SectionTitle({
  title,
  action,
}: {
  title: string;
  action?: string;
}) {
  return (
    <View style={styles.row}>
      <Text variant="titleLarge" style={styles.title}>
        {title}
      </Text>
      {action ? (
        <Text variant="labelLarge" style={styles.action}>
          {action}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    color: universityBrand.primaryDark,
    fontWeight: "700",
  },
  action: {
    color: universityBrand.primary,
    fontWeight: "700",
  },
});
