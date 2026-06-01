import { zodResolver } from "@hookform/resolvers/zod";
import DateTimePicker, {
    type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Platform, ScrollView, StyleSheet, View } from "react-native";
import { Button, Menu, Snackbar, Text } from "react-native-paper";

import { AppScreen } from "@/components/app-screen";
import { FormTextInput } from "@/components/form-text-input";
import { SectionTitle } from "@/components/section-title";
import { pickupPoints, universityBrand } from "@/constants/uniride";
import { t } from "@/lib/i18n";
import { createTripSchema, type CreateTripFormValues } from "@/lib/validators";
import { createTrip, hasCompleteVehicleInfo } from "@/services";
import { useCurrentProfile, useUniRideStore } from "@/store/use-uniride-store";

export function CreateTripScreen() {
  const router = useRouter();
  const profile = useCurrentProfile();
  const language = useUniRideStore((s) => s.language);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pickupMenuVisible, setPickupMenuVisible] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);
  const defaultDepartureDate = [
    oneHourFromNow.getFullYear(),
    String(oneHourFromNow.getMonth() + 1).padStart(2, "0"),
    String(oneHourFromNow.getDate()).padStart(2, "0"),
  ].join("-");
  const defaultDepartureHour = [
    String(oneHourFromNow.getHours()).padStart(2, "0"),
    String(oneHourFromNow.getMinutes()).padStart(2, "0"),
  ].join(":");

  const driverVehicle = useUniRideStore((state) =>
    profile?.id ? state.vehicles.find((item) => item.driver_id === profile.id) ?? null : null,
  );

  const canCreateTrip = hasCompleteVehicleInfo(driverVehicle);

  const { control, handleSubmit, setValue, watch } =
    useForm<CreateTripFormValues>({
      resolver: zodResolver(createTripSchema),
      defaultValues: {
        destination: "University of Annaba - Sidi Achour",
        pickupPoint: pickupPoints[3].name,
        departureDate: defaultDepartureDate,
        departureHour: defaultDepartureHour,
        availableSeats: 3,
        pricePerSeat: 50,
      },
    });

  const pickupPoint = watch("pickupPoint");
  const departureDate = watch("departureDate");
  const departureHour = watch("departureHour");

  const parsedDeparture = (() => {
    const [year, month, day] = departureDate
      .split("-")
      .map((value) => Number(value));
    const [hours, minutes] = departureHour
      .split(":")
      .map((value) => Number(value));

    if (
      !Number.isFinite(year) ||
      !Number.isFinite(month) ||
      !Number.isFinite(day) ||
      !Number.isFinite(hours) ||
      !Number.isFinite(minutes)
    ) {
      return oneHourFromNow;
    }

    return new Date(year, month - 1, day, hours, minutes);
  })();

  const pickerLocale = language === "fr" ? "fr-FR" : "en-GB";

  const handleDateChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }

    if (event.type !== "set" || !selected) {
      return;
    }

    const formattedDate = [
      selected.getFullYear(),
      String(selected.getMonth() + 1).padStart(2, "0"),
      String(selected.getDate()).padStart(2, "0"),
    ].join("-");

    setValue("departureDate", formattedDate, { shouldValidate: true });
  };

  const handleHourChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === "android") {
      setShowTimePicker(false);
    }

    if (event.type !== "set" || !selected) {
      return;
    }

    const formattedHour = [
      String(selected.getHours()).padStart(2, "0"),
      String(selected.getMinutes()).padStart(2, "0"),
    ].join(":");

    setValue("departureHour", formattedHour, { shouldValidate: true });
  };

  const onSubmit = handleSubmit(async (values) => {
    if (!canCreateTrip) {
      setMessage(t(language, "createTrip.vehicleRequiredBody"));
      return;
    }

    setLoading(true);
    try {
      const result = await createTrip(values);
      if (!result.ok) {
        setMessage(result.error ?? "Unable to create trip");
        return;
      }
      router.push("/driver-dashboard");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to create trip",
      );
    } finally {
      setLoading(false);
    }
  });

  return (
    <AppScreen
      title={t(language, "createTrip.title")}
      subtitle={t(language, "createTrip.subtitle")}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <SectionTitle title={t(language, "createTrip.basics")} />
          <FormTextInput
            control={control}
            name="destination"
            label={t(language, "createTrip.destination")}
          />
          <View style={styles.pickerGroup}>
            <Text variant="labelLarge">
              {t(language, "createTrip.departureDate")}
            </Text>
            <Button
              mode="outlined"
              icon="calendar-month"
              onPress={() => setShowDatePicker(true)}
            >
              {t(language, "createTrip.selectDate")}:{" "}
              {new Intl.DateTimeFormat(pickerLocale, {
                dateStyle: "medium",
              }).format(parsedDeparture)}
            </Button>
          </View>

          <View style={styles.pickerGroup}>
            <Text variant="labelLarge">
              {t(language, "createTrip.departureHour")}
            </Text>
            <Button
              mode="outlined"
              icon="clock-outline"
              onPress={() => setShowTimePicker(true)}
            >
              {t(language, "createTrip.selectHour")}:{" "}
              {new Intl.DateTimeFormat(pickerLocale, {
                hour: "2-digit",
                minute: "2-digit",
              }).format(parsedDeparture)}
            </Button>
          </View>
          <View style={styles.row}>
            <FormTextInput
              control={control}
              name="availableSeats"
              label={t(language, "createTrip.availableSeats")}
              keyboardType="number-pad"
            />
            <FormTextInput
              control={control}
              name="pricePerSeat"
              label={t(language, "createTrip.pricePerSeat")}
              keyboardType="decimal-pad"
            />
          </View>
          <FormTextInput
            control={control}
            name="routeNotes"
            label="Route notes"
            multiline
            numberOfLines={4}
            autoCapitalize="sentences"
          />
        </View>

        <View style={styles.card}>
          <SectionTitle title={t(language, "createTrip.pickupPoint")} />
          <Text variant="bodyMedium" style={styles.helper}>
            {t(language, "createTrip.pickupHelp")}
          </Text>
          <Menu
            visible={pickupMenuVisible}
            onDismiss={() => setPickupMenuVisible(false)}
            anchor={
              <Button
                mode="outlined"
                onPress={() => setPickupMenuVisible(true)}
                style={styles.selectButton}
                icon="chevron-down"
                contentStyle={styles.selectButtonContent}
              >
                {pickupPoints.find((point) => point.name === pickupPoint)
                  ?.neighborhood ?? t(language, "createTrip.selectPickup")}
              </Button>
            }
          >
            {pickupPoints.map((point) => (
              <Menu.Item
                key={point.id}
                title={point.neighborhood}
                onPress={() => {
                  setValue("pickupPoint", point.name, { shouldValidate: true });
                  setPickupMenuVisible(false);
                }}
              />
            ))}
          </Menu>
        </View>

        <View style={styles.card}>
          <SectionTitle title={t(language, "createTrip.publishedBy")} />
          <Text variant="bodyMedium">
            {profile?.full_name ?? t(language, "createTrip.currentUser")}
          </Text>
          <Text variant="bodyMedium">
            {profile?.role ?? t(language, "common.member")} •{" "}
            {t(language, "createTrip.verifiedMember")}
          </Text>
        </View>

        <Button
          mode="contained"
          loading={loading}
          onPress={onSubmit}
          buttonColor={universityBrand.primary}
        >
          {t(language, "createTrip.submit")}
        </Button>
      </ScrollView>

      <Snackbar visible={Boolean(message)} onDismiss={() => setMessage(null)}>
        {message}
      </Snackbar>

      {showDatePicker ? (
        <DateTimePicker
          value={parsedDeparture}
          mode="date"
          is24Hour
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={handleDateChange}
        />
      ) : null}

      {showTimePicker ? (
        <DateTimePicker
          value={parsedDeparture}
          mode="time"
          is24Hour
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={handleHourChange}
        />
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
    paddingBottom: 60,
  },
  card: {
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    padding: 18,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  pickerGroup: {
    gap: 8,
  },
  selectButton: {
    alignSelf: "stretch",
  },
  selectButtonContent: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
  },
  helper: {
    color: "#5E7193",
  },
});
