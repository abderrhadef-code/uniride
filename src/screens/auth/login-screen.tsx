import { zodResolver } from "@hookform/resolvers/zod";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { Button, Snackbar, Text } from "react-native-paper";

import { AppScreen } from "@/components/app-screen";
import { FormTextInput } from "@/components/form-text-input";
import { SectionTitle } from "@/components/section-title";
import { universityBrand } from "@/constants/uniride";
import { t } from "@/lib/i18n";
import { loginSchema, type LoginFormValues } from "@/lib/validators";
import { loginUniversityMember } from "@/services";
import { useUniRideStore } from "@/store/use-uniride-store";

export function LoginScreen() {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { control, handleSubmit } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const language = useUniRideStore((s) => s.language);

  const onSubmit = handleSubmit(async (values) => {
    setLoading(true);
    const result = await loginUniversityMember(values.email, values.password);
    setLoading(false);

    if (!result.ok) {
      setMessage(result.error ?? t(language, "login.errorFallback"));
      return;
    }

    router.replace("/");
  });

  return (
    <AppScreen
      title={t(language, "login.title")}
      subtitle={t(language, "login.subtitle")}
    >
      <View style={styles.hero}>
        <View style={styles.logoWrap}>
          <Image
            source={require("../../../assets/images/uniride.png")}
            style={styles.logo}
            contentFit="contain"
          />
        </View>
        <Text variant="displaySmall" style={styles.brand}>
          UniRide
        </Text>
        <Text variant="bodyMedium" style={styles.heroCopy}>
          {t(language, "login.heroCopy")}
        </Text>
      </View>

      <View style={styles.card}>
        <SectionTitle title={t(language, "login.formTitle")} />
        <FormTextInput
          control={control}
          name="email"
          label={t(language, "login.email")}
          placeholder={t(language, "login.emailPlaceholder")}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <FormTextInput
          control={control}
          name="password"
          label={t(language, "login.password")}
          placeholder={t(language, "login.passwordPlaceholder")}
          secureTextEntry
        />
        <Button
          mode="contained"
          loading={loading}
          onPress={onSubmit}
          buttonColor={universityBrand.primary}
        >
          {t(language, "login.submit")}
        </Button>
        <Button mode="text" onPress={() => router.push("/register")}>
          {t(language, "login.createAccount")}
        </Button>
      </View>

      <Snackbar
        visible={Boolean(message)}
        onDismiss={() => setMessage(null)}
        duration={3000}
      >
        {message}
      </Snackbar>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    padding: 20,
    gap: 10,
  },
  logoWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  logo: {
    width: 88,
    height: 88,
  },
  brand: {
    color: universityBrand.primaryDark,
    fontWeight: "900",
    textAlign: "center",
  },
  heroCopy: {
    color: "#5E7193",
    lineHeight: 22,
    textAlign: "center",
  },
  card: {
    gap: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    padding: 20,
  },
});
