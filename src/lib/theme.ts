import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from "react-native-paper";

import { universityBrand } from "@/constants/uniride";

const common = {
  colors: {
    primary: universityBrand.primary,
    secondary: universityBrand.accent,
    tertiary: universityBrand.success,
    error: universityBrand.danger,
    surfaceVariant: "#EAF1FF",
    outline: universityBrand.border,
    onPrimary: "#FFFFFF",
  },
};

export function buildPaperTheme(colorScheme: "light" | "dark"): MD3Theme {
  const base = colorScheme === "dark" ? MD3DarkTheme : MD3LightTheme;

  return {
    ...base,
    colors: {
      ...base.colors,
      ...common.colors,
      background:
        colorScheme === "dark" ? universityBrand.surfaceDark : "#F2F7FF",
      surface: colorScheme === "dark" ? "#10182B" : "#FFFFFF",
      surfaceDisabled: colorScheme === "dark" ? "#1B2741" : "#EAF1FF",
      onSurface: colorScheme === "dark" ? "#EAF0FF" : "#0F172A",
      onBackground: colorScheme === "dark" ? "#EAF0FF" : "#0F172A",
      onSurfaceVariant: colorScheme === "dark" ? "#B8C6E6" : "#466089",
      outlineVariant: colorScheme === "dark" ? "#26314B" : "#D7E4FF",
      elevation: base.colors.elevation,
    },
  };
}
