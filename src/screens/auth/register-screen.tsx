import { zodResolver } from "@hookform/resolvers/zod";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { Button, HelperText, Menu, Snackbar, Text } from "react-native-paper";

import { AppScreen } from "@/components/app-screen";
import { FormTextInput } from "@/components/form-text-input";
import { SectionTitle } from "@/components/section-title";
import { universityBrand } from "@/constants/uniride";
import { t } from "@/lib/i18n";
import { registerSchema, type RegisterFormValues } from "@/lib/validators";
import { registerUniversityMember } from "@/services";
import { useUniRideStore } from "@/store/use-uniride-store";

const roleButtons = [
  { value: "student", labelKey: "register.role.student" },
  { value: "driver", labelKey: "register.role.driver" },
  { value: "professor", labelKey: "register.role.professor" },
  { value: "worker", labelKey: "register.role.worker" },
] as const;

export function RegisterScreen() {
  const router = useRouter();
  const language = useUniRideStore((s) => s.language);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      password: "",
      role: "student",
      universityIdImage: "",
      driverLicenseImage: "",
    },
  });

  const universityIdImage = watch("universityIdImage");
  const driverLicenseImage = watch("driverLicenseImage");
  const role = watch("role");
  const [roleMenuVisible, setRoleMenuVisible] = useState(false);

  const pickImage = async (
    field: "universityIdImage" | "driverLicenseImage",
  ) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setMessage(t(language, "register.permissionRequired"));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
      allowsEditing: true,
      aspect: [4, 3],
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setValue(field, result.assets[0].uri, {
        shouldValidate: true,
      });
    }
  };

  useEffect(() => {
    if (role !== "driver" && driverLicenseImage) {
      setValue("driverLicenseImage", "", { shouldValidate: true });
    }
  }, [driverLicenseImage, role, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    setLoading(true);
    const result = await registerUniversityMember(values);
    setLoading(false);

    if (!result.ok) {
      setMessage(result.error ?? t(language, "register.errorFallback"));
      return;
    }

    router.replace("/verification-pending");
  });

  return (
    <AppScreen
      title={t(language, "register.title")}
      subtitle={t(language, "register.subtitle")}
    >
      <View style={styles.card}>
        <SectionTitle title={t(language, "register.section")} />
        <FormTextInput
          control={control}
          name="fullName"
          label={t(language, "register.fullName")}
          placeholder={t(language, "register.fullNamePlaceholder")}
          autoCapitalize="words"
        />
        <FormTextInput
          control={control}
          name="email"
          label={t(language, "register.email")}
          placeholder={t(language, "register.emailPlaceholder")}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <FormTextInput
          control={control}
          name="phone"
          label={t(language, "register.phone")}
          placeholder={t(language, "register.phonePlaceholder")}
          keyboardType="phone-pad"
        />
        <FormTextInput
          control={control}
          name="password"
          label={t(language, "register.password")}
          placeholder={t(language, "register.passwordPlaceholder")}
          secureTextEntry
        />

        <View style={styles.roleContainer}>
          <Text variant="labelLarge" style={styles.label}>
            {t(language, "register.role")}
          </Text>
          <Menu
            visible={roleMenuVisible}
            onDismiss={() => setRoleMenuVisible(false)}
            anchor={
              <Button
                mode="outlined"
                onPress={() => setRoleMenuVisible(true)}
                style={styles.roleSelect}
                icon="chevron-down"
                contentStyle={styles.roleSelectContent}
              >
                {t(
                  language,
                  roleButtons.find((b) => b.value === role)?.labelKey ??
                    "register.selectRole",
                )}
              </Button>
            }
          >
            {roleButtons.map((button) => (
              <Menu.Item
                key={button.value}
                onPress={() => {
                  setValue("role", button.value as RegisterFormValues["role"], {
                    shouldValidate: true,
                  });
                  setRoleMenuVisible(false);
                }}
                title={t(language, button.labelKey)}
              />
            ))}
          </Menu>
        </View>

        <View style={styles.uploadCard}>
          <Text variant="labelLarge" style={styles.label}>
            {t(language, "register.idCardImage")}
          </Text>
          <Button
            mode="outlined"
            onPress={() => pickImage("universityIdImage")}
          >
            {t(language, "register.uploadId")}
          </Button>
          {universityIdImage ? (
            <Image
              source={{ uri: universityIdImage }}
              style={styles.preview}
              contentFit="cover"
            />
          ) : null}
          {errors.universityIdImage?.message ? (
            <HelperText type="error">
              {errors.universityIdImage.message}
            </HelperText>
          ) : null}
        </View>

        {role === "driver" ? (
          <View style={styles.uploadCard}>
            <Text variant="labelLarge" style={styles.label}>
              {t(language, "register.driverLicenseImage")}
            </Text>
            <Button
              mode="outlined"
              onPress={() => pickImage("driverLicenseImage")}
            >
              {t(language, "register.uploadDriverLicense")}
            </Button>
            {driverLicenseImage ? (
              <Image
                source={{ uri: driverLicenseImage }}
                style={styles.preview}
                contentFit="cover"
              />
            ) : null}
            {errors.driverLicenseImage?.message ? (
              <HelperText type="error">
                {errors.driverLicenseImage.message}
              </HelperText>
            ) : null}
          </View>
        ) : null}

        <Button
          mode="contained"
          loading={loading}
          onPress={onSubmit}
          buttonColor={universityBrand.primary}
        >
          {t(language, "register.submit")}
        </Button>
        <Button mode="text" onPress={() => router.push("/login")}>
          {t(language, "register.haveAccount")}
        </Button>
      </View>

      <Snackbar
        visible={Boolean(message)}
        onDismiss={() => setMessage(null)}
        duration={3500}
      >
        {message}
      </Snackbar>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    padding: 20,
  },
  roleContainer: {
    gap: 10,
  },
  roleSelect: {
    alignSelf: "stretch",
    justifyContent: "flex-start",
  },
  roleSelectContent: {
    justifyContent: "space-between",
    flexDirection: "row-reverse",
  },
  label: {
    color: universityBrand.primaryDark,
    fontWeight: "700",
  },
  uploadCard: {
    gap: 10,
  },
  preview: {
    width: "100%",
    height: 180,
    borderRadius: 20,
  },
});
