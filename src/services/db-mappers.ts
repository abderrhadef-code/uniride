import { pickupPoints } from "@/constants/uniride";
import type {
    AdminReviewItem,
    Booking,
    EmergencyAlert,
    Message,
    NotificationItem,
    Profile,
    Trip,
    Vehicle,
} from "@/types/domain";

function pickupCoordinates(name: string) {
  return (
    pickupPoints.find((point) => point.name === name || point.id === name)
      ?.coordinates ?? pickupPoints[0].coordinates
  );
}

export function mapProfileRow(row: Record<string, any>): Profile {
  const isAdmin = Boolean(row.is_admin || row.role === "admin");

  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    is_admin: isAdmin,
    university_id_image: row.university_id_image ?? null,
    driver_license_image: row.driver_license_image ?? null,
    is_verified: Boolean(row.is_verified),
    rating: Number(row.rating ?? 0),
    created_at: row.created_at,
  };
}

export function mapProfileRowToAdminReview(
  row: Record<string, any>,
): AdminReviewItem {
  const profile = mapProfileRow(row);
  return {
    ...profile,
    documentPreview:
      profile.role === "driver"
        ? (profile.driver_license_image ??
          profile.university_id_image ??
          undefined)
        : (profile.university_id_image ?? undefined),
  };
}

export function mapVehicleRow(row: Record<string, any>): Vehicle {
  return {
    id: row.id,
    driver_id: row.driver_id,
    car_model: row.car_model,
    license_plate: row.license_plate,
    car_image: row.car_image ?? null,
  };
}

export function mapTripRow(row: Record<string, any>): Trip {
  const pickup =
    row.pickup_latitude != null && row.pickup_longitude != null
      ? {
          latitude: Number(row.pickup_latitude),
          longitude: Number(row.pickup_longitude),
        }
      : pickupCoordinates(row.pickup_point);

  const destination =
    row.destination_latitude != null && row.destination_longitude != null
      ? {
          latitude: Number(row.destination_latitude),
          longitude: Number(row.destination_longitude),
        }
      : pickupCoordinates(row.destination);

  const liveDriver =
    row.live_driver_latitude != null && row.live_driver_longitude != null
      ? {
          latitude: Number(row.live_driver_latitude),
          longitude: Number(row.live_driver_longitude),
        }
      : undefined;

  return {
    id: row.id,
    driver_id: row.driver_id,
    driver_name: row.driver_name ?? "Driver",
    driver_rating: Number(row.driver_rating ?? 0),
    car_model: row.car_model ?? "University shuttle",
    license_plate: row.license_plate,
    car_image: row.car_image ?? null,
    destination: row.destination,
    pickup_point: row.pickup_point,
    departure_time: row.departure_time,
    available_seats: Number(row.available_seats ?? 0),
    price_per_seat: Number(row.price_per_seat ?? 0),
    trip_status: row.trip_status,
    route_notes: row.route_notes ?? undefined,
    coordinates: {
      pickup,
      destination,
      liveDriver,
    },
  };
}

export function mapBookingRow(row: Record<string, any>): Booking {
  return {
    id: row.id,
    trip_id: row.trip_id,
    passenger_id: row.passenger_id,
    passenger_name: row.passenger_name,
    booking_status: row.booking_status,
    created_at: row.created_at,
  };
}

export function mapMessageRow(row: Record<string, any>): Message {
  return {
    id: row.id,
    sender_id: row.sender_id,
    receiver_id: row.receiver_id,
    trip_id: row.trip_id,
    message: row.message,
    created_at: row.created_at,
  };
}

export function mapNotificationRow(row: Record<string, any>): NotificationItem {
  return {
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    body: row.body,
    read_status: row.read_status,
    created_at: row.created_at,
  };
}

export function mapEmergencyAlertRow(row: Record<string, any>): EmergencyAlert {
  return {
    id: row.id,
    trip_id: row.trip_id,
    user_id: row.user_id,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    notes: row.notes ?? undefined,
    created_at: row.created_at,
  };
}
