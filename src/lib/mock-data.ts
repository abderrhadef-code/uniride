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

export const mockProfiles: Profile[] = [
  {
    id: "profile-driver-1",
    full_name: "Amine Salah",
    email: "amine.driver@univ-annaba.dz",
    phone: "+213 555 010 101",
    role: "driver",
    university_id_image:
      "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=1200",
    driver_license_image:
      "https://images.unsplash.com/photo-1516972810927-80185027ca84?w=1200",
    is_verified: true,
    rating: 4.9,
    created_at: "2026-04-18T09:00:00.000Z",
  },
  {
    id: "profile-student-1",
    full_name: "Nour Eddine Bensalem",
    email: "nour.student@univ-annaba.dz",
    phone: "+213 555 011 202",
    role: "student",
    university_id_image:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200",
    is_verified: false,
    rating: 4.7,
    created_at: "2026-05-02T08:30:00.000Z",
  },
  {
    id: "profile-prof-1",
    full_name: "Dr. Laila Kaci",
    email: "laila.prof@univ-annaba.dz",
    phone: "+213 555 012 303",
    role: "professor",
    university_id_image:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=1200",
    is_verified: true,
    rating: 4.95,
    created_at: "2026-04-10T08:30:00.000Z",
  },
];

export const mockVehicles: Vehicle[] = [
  {
    id: "vehicle-1",
    driver_id: "profile-driver-1",
    car_model: "Hyundai i20 - 2022",
    license_plate: "16-AB-2214",
    car_image:
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200",
  },
];

export const mockTrips: Trip[] = [
  {
    id: "trip-1",
    driver_id: "profile-driver-1",
    driver_name: "Amine Salah",
    driver_rating: 4.9,
    car_model: "Hyundai i20 - 2022",
    license_plate: "16-AB-2214",
    car_image:
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200",
    destination: "University of Annaba - Sidi Achour",
    pickup_point: pickupPoints[0].name,
    departure_time: "2026-05-15T07:30:00.000Z",
    available_seats: 3,
    price_per_seat: 150,
    trip_status: "scheduled",
    route_notes: "Morning ride with two campus stops.",
    coordinates: {
      pickup: pickupPoints[0].coordinates,
      destination: pickupPoints[4].coordinates,
      liveDriver: { latitude: 36.8418, longitude: 7.4581 },
    },
  },
  {
    id: "trip-2",
    driver_id: "profile-driver-1",
    driver_name: "Amine Salah",
    driver_rating: 4.9,
    car_model: "Hyundai i20 - 2022",
    license_plate: "16-AB-2214",
    car_image:
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200",
    destination: "University of Annaba - El Hadjar",
    pickup_point: pickupPoints[3].name,
    departure_time: "2026-05-15T16:15:00.000Z",
    available_seats: 2,
    price_per_seat: 120,
    trip_status: "scheduled",
    route_notes: "After-lunch return route.",
    coordinates: {
      pickup: pickupPoints[3].coordinates,
      destination: pickupPoints[5].coordinates,
      liveDriver: { latitude: 36.8949, longitude: 7.7601 },
    },
  },
  {
    id: "trip-3",
    driver_id: "profile-driver-1",
    driver_name: "Amine Salah",
    driver_rating: 4.9,
    car_model: "Hyundai i20 - 2022",
    license_plate: "16-AB-2214",
    car_image:
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200",
    destination: "University of Annaba - Sidi Achour",
    pickup_point: pickupPoints[1].name,
    departure_time: "2026-05-16T07:00:00.000Z",
    available_seats: 4,
    price_per_seat: 100,
    trip_status: "scheduled",
    route_notes: "Express route for lecture time.",
    coordinates: {
      pickup: pickupPoints[1].coordinates,
      destination: pickupPoints[4].coordinates,
      liveDriver: { latitude: 36.8846, longitude: 7.7541 },
    },
  },
];

export const mockBookings: Booking[] = [
  {
    id: "booking-1",
    trip_id: "trip-1",
    passenger_id: "profile-student-1",
    passenger_name: "Nour Eddine Bensalem",
    booking_status: "pending",
    created_at: "2026-05-15T06:55:00.000Z",
  },
];

export const mockMessages: Message[] = [
  {
    id: "message-1",
    sender_id: "profile-driver-1",
    receiver_id: "profile-student-1",
    trip_id: "trip-1",
    message: "I will be near Berrahal station in 10 minutes.",
    created_at: "2026-05-15T06:58:00.000Z",
  },
  {
    id: "message-2",
    sender_id: "profile-student-1",
    receiver_id: "profile-driver-1",
    trip_id: "trip-1",
    message: "Perfect, I am waiting at the pickup point.",
    created_at: "2026-05-15T06:59:00.000Z",
  },
];

export const mockNotifications: NotificationItem[] = [
  {
    id: "notification-1",
    user_id: "profile-student-1",
    title: "Booking accepted",
    body: "Your ride to Sidi Achour has been approved.",
    read_status: "unread",
    created_at: "2026-05-15T06:40:00.000Z",
  },
  {
    id: "notification-2",
    user_id: "profile-driver-1",
    title: "Driver near pickup point",
    body: "Trip trip-1 is approaching Berrahal.",
    read_status: "read",
    created_at: "2026-05-15T06:50:00.000Z",
  },
];

export const mockEmergencyAlerts: EmergencyAlert[] = [];

export const mockAdminReviews: AdminReviewItem[] = mockProfiles.map(
  (profile) => ({
    ...profile,
    documentPreview:
      profile.role === "driver"
        ? (profile.driver_license_image ??
          profile.university_id_image ??
          undefined)
        : (profile.university_id_image ?? undefined),
  }),
);
