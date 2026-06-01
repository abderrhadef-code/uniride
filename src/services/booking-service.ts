import { hasSupabaseConfig } from "@/lib/env";
import { supabase } from "@/lib/supabase";
import { bootstrapUniversitySession } from "@/services/auth-service";
import { useUniRideStore } from "@/store/use-uniride-store";
import type { BookingStatus } from "@/types/domain";

export async function requestSeat(
  tripId: string,
  passengerId: string,
  passengerName: string,
) {
  console.debug("[requestSeat] booking:", {
    tripId,
    passengerId,
    passengerName,
  });
  if (hasSupabaseConfig()) {
    const { data: tripRow, error: tripError } = await supabase
      .from("trips")
      .select("available_seats")
      .eq("id", tripId)
      .maybeSingle();

    if (tripError) {
      return { ok: false, error: tripError.message };
    }

    if (!tripRow || Number(tripRow.available_seats) <= 0) {
      return { ok: false, error: "No seats available for this trip" };
    }

    const { data, error } = await supabase
      .from("bookings")
      .insert({
        trip_id: tripId,
        passenger_id: passengerId,
        passenger_name: passengerName,
        booking_status: "pending",
      })
      .select()
      .single();

    console.debug("[requestSeat] Supabase response:", { data, error });
    if (!error && data?.id) {
      console.debug("[requestSeat] booking created, bootstrapping session");
      await bootstrapUniversitySession();
      return { ok: true, bookingId: data.id as string };
    }

    console.warn("[requestSeat] Supabase error, returning error");
    return { ok: false, error: error?.message ?? "Unable to request seat" };
  }

  const trip = useUniRideStore
    .getState()
    .trips.find((item) => item.id === tripId);

  if (trip && trip.available_seats <= 0) {
    return { ok: false, error: "No seats available for this trip" };
  }

  console.debug("[requestSeat] Supabase unavailable, using local store");
  const bookingId = await useUniRideStore
    .getState()
    .actions.requestBooking(tripId, passengerId, passengerName);
  console.debug("[requestSeat] local booking created:", bookingId);
  return bookingId
    ? { ok: true, bookingId }
    : { ok: false, error: "Unable to request seat" };
}

export async function respondBooking(bookingId: string, status: BookingStatus) {
  console.debug("[respondBooking] starting:", { bookingId, status });
  if (hasSupabaseConfig()) {
    const { data: bookingRow } = await supabase
      .from("bookings")
      .select("trip_id")
      .eq("id", bookingId)
      .maybeSingle();

    console.debug("[respondBooking] fetched booking:", bookingRow);

    const { data, error } = await supabase
      .from("bookings")
      .update({ booking_status: status })
      .eq("id", bookingId)
      .select()
      .single();

    console.debug("[respondBooking] update response:", { data, error });

    if (!error && status === "accepted" && bookingRow?.trip_id) {
      console.debug(
        "[respondBooking] decrementing seats for trip:",
        bookingRow.trip_id,
      );
      const { data: tripRow } = await supabase
        .from("trips")
        .select("available_seats")
        .eq("id", bookingRow.trip_id)
        .maybeSingle();

      if (tripRow) {
        const nextAvailableSeats = Math.max(
          0,
          Number(tripRow.available_seats) - 1,
        );
        await supabase
          .from("trips")
          .update({
            available_seats: nextAvailableSeats,
          })
          .eq("id", bookingRow.trip_id);

        if (nextAvailableSeats === 0) {
          console.debug(
            "[respondBooking] cancelling remaining pending bookings for trip:",
            bookingRow.trip_id,
          );
          await supabase
            .from("bookings")
            .update({ booking_status: "cancelled" })
            .eq("trip_id", bookingRow.trip_id)
            .eq("booking_status", "pending");
        }
      }
    }

    if (!error) {
      console.debug("[respondBooking] bootstrapping session");
      await bootstrapUniversitySession();
    } else {
      console.error("[respondBooking] error:", error);
    }

    return { ok: !error, error: error?.message };
  }

  console.debug("[respondBooking] using local store");
  useUniRideStore.getState().actions.respondToBooking(bookingId, status);
  return { ok: true };
}

export async function cancelBooking(bookingId: string) {
  if (hasSupabaseConfig()) {
    const { data: bookingRow } = await supabase
      .from("bookings")
      .select("trip_id, booking_status, passenger_name")
      .eq("id", bookingId)
      .maybeSingle();

    const { error } = await supabase
      .from("bookings")
      .update({ booking_status: "cancelled" })
      .eq("id", bookingId);

    if (
      !error &&
      bookingRow?.booking_status === "accepted" &&
      bookingRow.trip_id
    ) {
      const { data: tripRow } = await supabase
        .from("trips")
        .select("available_seats")
        .eq("id", bookingRow.trip_id)
        .maybeSingle();

      if (tripRow) {
        await supabase
          .from("trips")
          .update({
            available_seats: Number(tripRow.available_seats) + 1,
          })
          .eq("id", bookingRow.trip_id);
      }
    }

    if (!error) {
      await bootstrapUniversitySession();
    }

    return { ok: !error, error: error?.message };
  }

  useUniRideStore.getState().actions.cancelBooking(bookingId);
  return { ok: true };
}

export async function listDriverBookings(driverId: string) {
  return useUniRideStore
    .getState()
    .bookings.filter((booking) =>
      useUniRideStore
        .getState()
        .trips.some(
          (trip) => trip.id === booking.trip_id && trip.driver_id === driverId,
        ),
    );
}

export async function listPassengerBookings(passengerId: string) {
  return useUniRideStore
    .getState()
    .bookings.filter((booking) => booking.passenger_id === passengerId);
}
