import { hasSupabaseConfig } from "@/lib/env";
import { supabase } from "@/lib/supabase";
import { bootstrapUniversitySession } from "@/services/auth-service";
import { mapVehicleRow } from "@/services/db-mappers";
import { useUniRideStore } from "@/store/use-uniride-store";

type VehicleInput = {
  carModel: string;
  licensePlate: string;
  carImage?: string;
};

export function hasCompleteVehicleInfo(
  vehicle:
    | {
        car_model?: string | null;
        license_plate?: string | null;
        car_image?: string | null;
      }
    | null
    | undefined,
) {
  return Boolean(
    vehicle?.car_model?.trim() &&
    vehicle?.license_plate?.trim() &&
    vehicle?.car_image?.trim(),
  );
}

export function getDriverVehicle(driverId: string) {
  return (
    useUniRideStore
      .getState()
      .vehicles.find((vehicle) => vehicle.driver_id === driverId) ?? null
  );
}

function createVehicleId() {
  return `vehicle-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function saveDriverVehicle(input: VehicleInput) {
  const currentProfile = useUniRideStore.getState().currentProfile;

  if (!currentProfile) {
    return { ok: false, error: "Profile not available." };
  }

  const payload = {
    driver_id: currentProfile.id,
    car_model: input.carModel.trim(),
    license_plate: input.licensePlate.trim(),
    car_image: input.carImage?.trim() ? input.carImage.trim() : null,
  };

  console.debug("[saveDriverVehicle] payload:", payload);

  if (hasSupabaseConfig()) {
    const { data, error } = await supabase
      .from("vehicles")
      .upsert(payload, { onConflict: "driver_id" })
      .select()
      .single();

    if (error) {
      console.debug("[saveDriverVehicle] supabase error:", error);
      return { ok: false, error: error.message };
    }

    if (data) {
      console.debug("[saveDriverVehicle] supabase data:", data);
      const vehicle = mapVehicleRow(data as Record<string, unknown>);
      useUniRideStore.setState((state) => {
        const vehicles = [...state.vehicles];
        const existingIndex = vehicles.findIndex(
          (item) => item.driver_id === currentProfile.id,
        );

        if (existingIndex >= 0) {
          vehicles[existingIndex] = vehicle;
        } else {
          vehicles.unshift(vehicle);
        }

        return { vehicles };
      });
    }

    await bootstrapUniversitySession();
    return { ok: true };
  }

  useUniRideStore.setState((state) => {
    const vehicles = [...state.vehicles];
    const existingIndex = vehicles.findIndex(
      (vehicle) => vehicle.driver_id === currentProfile.id,
    );

    const nextVehicle = {
      id: existingIndex >= 0 ? vehicles[existingIndex].id : createVehicleId(),
      driver_id: currentProfile.id,
      car_model: payload.car_model,
      license_plate: payload.license_plate,
      car_image: payload.car_image,
    };

    if (existingIndex >= 0) {
      vehicles[existingIndex] = nextVehicle;
    } else {
      vehicles.unshift(nextVehicle);
    }

    return { vehicles };
  });

  return { ok: true };
}
