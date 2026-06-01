import {
    Controller,
    type Control,
    type FieldValues,
    type Path,
} from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { HelperText, TextInput } from "react-native-paper";

import { universityBrand } from "@/constants/uniride";

type FormTextInputProps<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  label: string;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?:
    | "default"
    | "email-address"
    | "phone-pad"
    | "number-pad"
    | "decimal-pad";
  multiline?: boolean;
  numberOfLines?: number;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
};

export function FormTextInput<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  secureTextEntry,
  keyboardType = "default",
  multiline,
  numberOfLines,
  autoCapitalize = "none",
}: FormTextInputProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({
        field: { onBlur, onChange, value },
        fieldState: { error },
      }) => (
        <View style={styles.container}>
          <TextInput
            mode="outlined"
            label={label}
            placeholder={placeholder}
            value={value as string}
            onChangeText={onChange}
            onBlur={onBlur}
            secureTextEntry={secureTextEntry}
            keyboardType={keyboardType}
            multiline={multiline}
            numberOfLines={numberOfLines}
            autoCapitalize={autoCapitalize}
            style={styles.input}
            outlineColor={universityBrand.border}
            activeOutlineColor={universityBrand.primary}
          />
          {error?.message ? (
            <HelperText type="error">{error.message}</HelperText>
          ) : null}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  input: {
    backgroundColor: "#FFFFFF",
  },
});
