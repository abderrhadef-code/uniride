import { StyleSheet, View } from "react-native";
import { Button, Text, TextInput } from "react-native-paper";

import { universityBrand } from "@/constants/uniride";
import { t } from "@/lib/i18n";
import { useUniRideStore } from "@/store/use-uniride-store";
import type { RideFilters } from "@/types/domain";

type RideFilterBarProps = {
  value: RideFilters;
  onChange: (value: Partial<RideFilters>) => void;
  onReset: () => void;
};

export function RideFilterBar({
  value,
  onChange,
  onReset,
}: RideFilterBarProps) {
  const language = useUniRideStore((state) => state.language);

  return (
    <View style={styles.container}>
      <Text variant="labelLarge" style={styles.label}>
        {t(language, "rideFilter.title")}
      </Text>
      <TextInput
        mode="outlined"
        placeholder={t(language, "rideFilter.search")}
        value={value.search}
        onChangeText={(search) => onChange({ search })}
        outlineColor={universityBrand.border}
        activeOutlineColor={universityBrand.primary}
      />
      <View style={styles.row}>
        <TextInput
          mode="outlined"
          placeholder={t(language, "rideFilter.pickup")}
          style={styles.flex}
          value={value.pickupPoint}
          onChangeText={(pickupPoint) => onChange({ pickupPoint })}
          outlineColor={universityBrand.border}
          activeOutlineColor={universityBrand.primary}
        />
        <TextInput
          mode="outlined"
          placeholder={t(language, "rideFilter.destination")}
          style={styles.flex}
          value={value.destination}
          onChangeText={(destination) => onChange({ destination })}
          outlineColor={universityBrand.border}
          activeOutlineColor={universityBrand.primary}
        />
      </View>
      <View style={styles.row}>
        <TextInput
          mode="outlined"
          placeholder={t(language, "rideFilter.departure")}
          style={styles.flex}
          value={value.departureTime}
          onChangeText={(departureTime) => onChange({ departureTime })}
          outlineColor={universityBrand.border}
          activeOutlineColor={universityBrand.primary}
        />
        <Button mode="text" onPress={onReset}>
          {t(language, "rideFilter.reset")}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 16,
  },
  label: {
    color: universityBrand.primaryDark,
    fontWeight: "700",
  },
  row: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  flex: {
    flex: 1,
  },
});
