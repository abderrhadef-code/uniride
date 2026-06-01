export type UserRole = "student" | "driver" | "professor" | "worker" | "admin";

export type VerificationStatus =
  | "pending"
  | "verified"
  | "rejected"
  | "suspended";
export type TripStatus = "scheduled" | "active" | "completed" | "cancelled";
export type BookingStatus = "pending" | "accepted" | "rejected" | "cancelled";
export type NotificationStatus = "unread" | "read";

export type GeoPoint = {
  latitude: number;
  longitude: number;
};

export type PickupPoint = {
  id: string;
  name: string;
  neighborhood: string;
  coordinates: GeoPoint;
  description: string;
};

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: UserRole;
  is_admin?: boolean;
  university_id_image?: string | null;
  driver_license_image?: string | null;
  is_verified: boolean;
  rating: number;
  created_at: string;
};

export type Vehicle = {
  id: string;
  driver_id: string;
  car_model: string;
  license_plate: string;
  car_image?: string | null;
};

export type Trip = {
  id: string;
  driver_id: string;
  driver_name: string;
  driver_rating: number;
  car_model: string;
  license_plate: string;
  car_image?: string | null;
  destination: string;
  pickup_point: string;
  departure_time: string;
  available_seats: number;
  price_per_seat: number;
  trip_status: TripStatus;
  route_notes?: string;
  coordinates: {
    pickup: GeoPoint;
    destination: GeoPoint;
    liveDriver?: GeoPoint;
  };
};

export type Booking = {
  id: string;
  trip_id: string;
  passenger_id: string;
  passenger_name: string;
  booking_status: BookingStatus;
  created_at: string;
};

export type Message = {
  id: string;
  sender_id: string;
  receiver_id: string;
  trip_id: string;
  message: string;
  created_at: string;
};

export type NotificationItem = {
  id: string;
  user_id: string;
  title: string;
  body: string;
  read_status: NotificationStatus;
  created_at: string;
};

export type EmergencyAlert = {
  id: string;
  trip_id: string;
  user_id: string;
  latitude: number;
  longitude: number;
  created_at: string;
  notes?: string;
};

export type RideFilters = {
  search: string;
  pickupPoint: string;
  destination: string;
  departureTime: string;
};

export type AuthSessionState = {
  userId: string | null;
  email: string | null;
  phone: string | null;
  role: UserRole | null;
  verificationStatus: VerificationStatus;
  fullName: string | null;
  isAuthenticated: boolean;
};

export type AdminReviewItem = Profile & {
  documentPreview?: string | null;
};
