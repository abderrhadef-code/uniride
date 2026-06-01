import { hasSupabaseConfig } from "@/lib/env";
import { t } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import { hasCompleteVehicleInfo } from "@/services";
import { bootstrapUniversitySession } from "@/services/auth-service";
import { mapTripRow } from "@/services/db-mappers";
import { notifyTripEvent } from "@/services/notification-service";
import type { CreateTripInput } from "@/store/use-uniride-store";
import { useUniRideStore } from "@/store/use-uniride-store";
import type { Trip } from "@/types/domain";

function toDepartureDateTime(input: {
  departureDate?: string;
  departureHour?: string;
  departureTime?: string;
}) {
  if (input.departureTime) {
    return input.departureTime;
  }

  if (input.departureDate && input.departureHour) {
    return `${input.departureDate}T${input.departureHour}`;
  }

  return undefined;
}

export async function listTrips(): Promise<Trip[]> {
  if (hasSupabaseConfig()) {
    const { data } = await supabase
      .from("trips")
      .select("*")
      .order("departure_time", { ascending: true });
    if (data) {
      return (data as Record<string, unknown>[]).map(mapTripRow);
    }
  }

  return useUniRideStore.getState().trips;
}

export async function getTripById(tripId: string) {
  if (hasSupabaseConfig()) {
    const { data } = await supabase
      .from("trips")
      .select("*")
      .eq("id", tripId)
      .maybeSingle();
    if (data) {
      return mapTripRow(data as Record<string, unknown>);
    }
  }

  return (
    useUniRideStore.getState().trips.find((trip) => trip.id === tripId) ?? null
  );
}

export async function createTrip(input: CreateTripInput) {
  const departureDateTime = toDepartureDateTime(input);

  if (!departureDateTime) {
    return { ok: false, error: "Departure date and hour are required." };
  }

  if (hasSupabaseConfig()) {
    const state = useUniRideStore.getState();
    const currentProfile = state.currentProfile;
    const language = state.language;

    if (!currentProfile) {
      return { ok: false, error: "Profile not available." };
    }

    const vehicle = state.vehicles.find(
      (v) => v.driver_id === currentProfile.id,
    );

    if (!hasCompleteVehicleInfo(vehicle)) {
      return {
        ok: false,
        error: t(language, "createTrip.vehicleRequiredBody"),
      };
    }

    const payload: Record<string, unknown> = {
      driver_id: currentProfile.id,
      driver_name: currentProfile.full_name,
      driver_rating:
        currentProfile.rating && currentProfile.rating > 0
          ? currentProfile.rating
          : 5,
      start_location: input.pickupPoint,
      destination: input.destination,
      pickup_point: input.pickupPoint,
      departure_time: departureDateTime,
      available_seats: input.availableSeats,
      price_per_seat: input.pricePerSeat,
    };

    if (vehicle) {
      payload.car_model = vehicle.car_model;
      if (vehicle.license_plate) payload.license_plate = vehicle.license_plate;
      if (vehicle.car_image) payload.car_image = vehicle.car_image;
    }

    console.debug("[createTrip] payload:", payload);
    const { data, error } = await supabase
      .from("trips")
      .insert(payload)
      .select()
      .single();
    console.debug("[createTrip] supabase response:", { data, error });
    if (error) {
      return { ok: false, error: error.message };
    }

    if (!data?.id) {
      return { ok: false, error: "Trip was not created in Supabase." };
    }

    await bootstrapUniversitySession();
    await notifyTripEvent(
      currentProfile.id,
      t(language, "createTrip.createdTitle"),
      t(language, "createTrip.createdBody", {
        destination: input.destination,
      }),
    );
    return { ok: true, tripId: data.id as string };
  }

  const state = useUniRideStore.getState();
  const currentProfile = state.currentProfile;
  if (!currentProfile) {
    return { ok: false, error: "Profile not available." };
  }

  const tripId = await useUniRideStore.getState().actions.createTrip({
    ...input,
    departureTime: departureDateTime,
  });
  console.debug("[createTrip] created locally", tripId);

  return { ok: true, tripId };
}

export async function updateTrip(
  tripId: string,
  input: Partial<CreateTripInput>,
) {
  const departureDateTime = toDepartureDateTime(input);

  if (hasSupabaseConfig()) {
    const payload: Record<string, unknown> = {
      start_location: input.pickupPoint,
      destination: input.destination,
      pickup_point: input.pickupPoint,
      available_seats: input.availableSeats,
      price_per_seat: input.pricePerSeat,
    };

    if (departureDateTime) {
      payload.departure_time = departureDateTime;
    }

    const { error } = await supabase
      .from("trips")
      .update(payload)
      .eq("id", tripId);

    if (!error) {
      await bootstrapUniversitySession();
    }

    return { ok: !error };
  }

  useUniRideStore.getState().actions.updateTrip(tripId, {
    ...input,
    departureTime: departureDateTime ?? input.departureTime,
  });
  return { ok: true };
}

export async function cancelTrip(tripId: string) {
  const trip = useUniRideStore
    .getState()
    .trips.find((item) => item.id === tripId);

  if (!trip) {
    return { ok: false, error: "Trip not found" };
  }

  const departureTs = new Date(trip.departure_time).getTime();
  const canCancel =
    ["scheduled", "active"].includes(trip.trip_status) &&
    Number.isFinite(departureTs) &&
    departureTs > Date.now();

  if (!canCancel) {
    return {
      ok: false,
      error:
        "This trip can no longer be cancelled because departure time has passed.",
    };
  }

  if (hasSupabaseConfig()) {
    const { error } = await supabase
      .from("trips")
      .update({ trip_status: "cancelled" })
      .eq("id", tripId);

    if (!error) {
      await bootstrapUniversitySession();
    }

    return { ok: !error, error: error?.message };
  }

  useUniRideStore.getState().actions.cancelTrip(tripId);
  return { ok: true };
}

export async function deleteTrip(tripId: string) {
  if (hasSupabaseConfig()) {
    const { error } = await supabase.from("trips").delete().eq("id", tripId);

    if (!error) {
      await bootstrapUniversitySession();
    }

    return { ok: !error, error: error?.message };
  }

  useUniRideStore.setState((state) => {
    const trips = state.trips.filter((trip) => trip.id !== tripId);
    return {
      trips,
      bookings: state.bookings.filter((booking) => booking.trip_id !== tripId),
      messages: state.messages.filter((message) => message.trip_id !== tripId),
      selectedTripId:
        state.selectedTripId === tripId
          ? (trips[0]?.id ?? null)
          : state.selectedTripId,
    };
  });

  return { ok: true };
}
