import { zodResolver } from "@hookform/resolvers/zod";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Card, Snackbar, Text } from "react-native-paper";

import { AppScreen } from "@/components/app-screen";
import { FormTextInput } from "@/components/form-text-input";
import { SectionTitle } from "@/components/section-title";
import { universityBrand } from "@/constants/uniride";
import { t } from "@/lib/i18n";
import { vehicleSchema, type VehicleFormValues } from "@/lib/validators";
import { saveDriverVehicle } from "@/services";
import { useCurrentProfile, useUniRideStore } from "@/store/use-uniride-store";

export function VehicleScreen() {
  const profile = useCurrentProfile();
  const allVehicles = useUniRideStore((state) => state.vehicles);
  const language = useUniRideStore((state) => state.language);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const vehicle = useMemo(
    () => allVehicles.find((item) => item.driver_id === profile?.id) ?? null,
    [allVehicles, profile?.id],
  );

  const { control, handleSubmit, reset, setValue, watch } =
    useForm<VehicleFormValues>({
      resolver: zodResolver(vehicleSchema),
      defaultValues: {
        carModel: "",
        licensePlate: "",
        carImage: "",
      },
    });

  const carImage = watch("carImage");

  useEffect(() => {
    if (vehicle) {
      reset({
        carModel: vehicle.car_model,
        licensePlate: vehicle.license_plate,
        carImage: vehicle.car_image ?? "",
      });
    }
  }, [reset, vehicle]);

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setMessage(t(language, "vehicle.permissionRequired"));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
      allowsEditing: true,
      aspect: [4, 3],
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setValue("carImage", result.assets[0].uri, { shouldValidate: true });
    }
  };

  const onSubmit = handleSubmit(async (values) => {
    setLoading(true);
    try {
      const result = await saveDriverVehicle(values);
      if (!result.ok) {
        setMessage(result.error ?? t(language, "vehicle.errorFallback"));
        return;
      }

      setIsEditing(false);
      setMessage(t(language, "vehicle.saved"));
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : t(language, "vehicle.errorFallback"),
      );
    } finally {
      setLoading(false);
    }
  });

  return (
    <AppScreen
      title={t(language, "vehicle.title")}
      subtitle={t(language, "vehicle.subtitle")}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {vehicle && !isEditing ? (
          <Card style={styles.card} mode="elevated">
            <Card.Content style={styles.cardContent}>
              <SectionTitle title={t(language, "vehicle.yourVehicle")} />
              <View style={styles.vehicleCardHeader}>
                <View style={styles.vehicleMeta}>
                  <Text variant="titleMedium" style={styles.vehicleTitle}>
                    {vehicle.car_model}
                  </Text>
                  <Text variant="bodyMedium">
                    {t(language, "vehicle.plate", {
                      value: vehicle.license_plate,
                    })}
                  </Text>
                  <Text variant="bodyMedium">
                    {vehicle.car_image
                      ? t(language, "vehicle.photoAdded")
                      : t(language, "vehicle.photoMissing")}
                  </Text>
                </View>
                <Button mode="outlined" onPress={() => setIsEditing(true)}>
                  {t(language, "vehicle.edit")}
                </Button>
              </View>
              {vehicle.car_image ? (
                <Image
                  source={{ uri: vehicle.car_image }}
                  style={styles.preview}
                  contentFit="cover"
                />
              ) : null}
            </Card.Content>
          </Card>
        ) : (
          <>
            <Card style={styles.card} mode="elevated">
              <Card.Content style={styles.cardContent}>
                <SectionTitle title={t(language, "vehicle.info")} />
                <FormTextInput
                  control={control}
                  name="carModel"
                  label={t(language, "vehicle.model")}
                  placeholder={t(language, "vehicle.modelPlaceholder")}
                />
                <FormTextInput
                  control={control}
                  name="licensePlate"
                  label={t(language, "vehicle.license")}
                  placeholder={t(language, "vehicle.licensePlaceholder")}
                />

                <View style={styles.uploadSection}>
                  <Text variant="labelLarge" style={styles.label}>
                    {t(language, "vehicle.image")}
                  </Text>
                  <Button mode="outlined" onPress={pickImage}>
                    {t(language, "vehicle.upload")}
                  </Button>
                  {carImage ? (
                    <Image
                      source={{ uri: carImage }}
                      style={styles.preview}
                      contentFit="cover"
                    />
                  ) : null}
                </View>
              </Card.Content>
            </Card>

            <Button
              mode="contained"
              loading={loading}
              onPress={onSubmit}
              buttonColor={universityBrand.primary}
            >
              {vehicle
                ? t(language, "vehicle.update")
                : t(language, "vehicle.save")}
            </Button>
          </>
        )}
      </ScrollView>

      <Snackbar visible={Boolean(message)} onDismiss={() => setMessage(null)}>
        {message}
      </Snackbar>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
    paddingBottom: 60,
  },
  card: {
    borderRadius: 28,
    backgroundColor: "#FFFFFF",
  },
  cardContent: {
    gap: 12,
  },
  vehicleCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  vehicleMeta: {
    flex: 1,
    gap: 4,
  },
  vehicleTitle: {
    color: universityBrand.primaryDark,
    fontWeight: "800",
  },
  uploadSection: {
    gap: 10,
  },
  label: {
    color: universityBrand.primaryDark,
    fontWeight: "700",
  },
  preview: {
    width: "100%",
    height: 180,
    borderRadius: 20,
  },
});
