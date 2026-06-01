import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { pickupPoints } from "@/constants/uniride";
import { hasSupabaseConfig } from "@/lib/env";
import { t } from "@/lib/i18n";
import {
    mockAdminReviews,
    mockBookings,
    mockEmergencyAlerts,
    mockMessages,
    mockNotifications,
    mockProfiles,
    mockTrips,
    mockVehicles,
} from "@/lib/mock-data";
import type {
    AdminReviewItem,
    AuthSessionState,
    Booking,
    BookingStatus,
    EmergencyAlert,
    GeoPoint,
    Message,
    NotificationItem,
    Profile,
    RideFilters,
    Trip,
    TripStatus,
    UserRole,
} from "@/types/domain";

export type RegisterInput = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  universityIdImage: string;
  driverLicenseImage?: string;
};

export type CreateTripInput = {
  destination: string;
  pickupPoint: string;
  departureDate: string;
  departureHour: string;
  departureTime?: string;
  availableSeats: number;
  pricePerSeat: number;
  routeNotes?: string;
};

type TripUpdateInput = Partial<CreateTripInput> & {
  trip_status?: TripStatus;
};

type AuthState = AuthSessionState & {
  authError: string | null;
};

export type AppLanguage = "fr" | "en";

type UniRideState = {
  auth: AuthState;
  language: AppLanguage;
  hasHydrated: boolean;
  authBootstrapComplete: boolean;
  currentProfile: Profile | null;
  profiles: Profile[];
  vehicles: typeof mockVehicles;
  trips: Trip[];
  bookings: Booking[];
  messages: Message[];
  notifications: NotificationItem[];
  emergencyAlerts: EmergencyAlert[];
  adminReviews: AdminReviewItem[];
  rideFilters: RideFilters;
  selectedTripId: string | null;
  actions: {
    setLanguage: (language: AppLanguage) => void;
    setFilters: (filters: Partial<RideFilters>) => void;
    clearAuthError: () => void;
    login: (email: string, password: string) => Promise<boolean>;
    register: (input: RegisterInput) => Promise<boolean>;
    logout: () => void;
    syncCurrentVerification: () => void;
    verifyProfile: (profileId: string, isVerified?: boolean) => void;
    suspendProfile: (profileId: string) => void;
    createTrip: (input: CreateTripInput) => Promise<string>;
    updateTrip: (tripId: string, input: TripUpdateInput) => void;
    cancelTrip: (tripId: string) => void;
    requestBooking: (
      tripId: string,
      passengerId: string,
      passengerName: string,
    ) => Promise<string | null>;
    respondToBooking: (bookingId: string, status: BookingStatus) => void;
    cancelBooking: (bookingId: string) => void;
    sendMessage: (
      message: Omit<Message, "id" | "created_at"> & { message: string },
    ) => void;
    addNotification: (
      notification: Omit<NotificationItem, "id" | "created_at">,
    ) => void;
    markNotificationRead: (notificationId: string) => void;
    createEmergencyAlert: (
      alert: Omit<EmergencyAlert, "id" | "created_at">,
    ) => void;
    setDriverLocation: (tripId: string, location: GeoPoint) => void;
    rateDriver: (driverId: string, rating: number) => void;
    selectTrip: (tripId: string | null) => void;
  };
};

const demoAuth: AuthState = {
  userId: null,
  email: null,
  phone: null,
  role: null,
  verificationStatus: "pending",
  fullName: null,
  isAuthenticated: false,
  authError: null,
};

const initialFilters: RideFilters = {
  search: "",
  pickupPoint: "",
  destination: "",
  departureTime: "",
};

const createId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const createNotification = (
  userId: string,
  title: string,
  body: string,
): NotificationItem => ({
  id: createId("notification"),
  user_id: userId,
  title,
  body,
  read_status: "unread",
  created_at: new Date().toISOString(),
});

export function getPickupPointByName(name: string) {
  return (
    pickupPoints.find((point) => point.name === name || point.id === name) ??
    pickupPoints[0]
  );
}

export const useUniRideStore = create<UniRideState>()(
  persist(
    (set, get) => ({
      auth: demoAuth,
      language: "fr",
      hasHydrated: false,
      authBootstrapComplete: false,
      currentProfile: null,
      profiles: hasSupabaseConfig() ? [] : [...mockProfiles],
      vehicles: hasSupabaseConfig() ? [] : [...mockVehicles],
      trips: hasSupabaseConfig() ? [] : [...mockTrips],
      bookings: hasSupabaseConfig() ? [] : [...mockBookings],
      messages: hasSupabaseConfig() ? [] : [...mockMessages],
      notifications: hasSupabaseConfig() ? [] : [...mockNotifications],
      emergencyAlerts: hasSupabaseConfig() ? [] : [...mockEmergencyAlerts],
      adminReviews: hasSupabaseConfig() ? [] : [...mockAdminReviews],
      rideFilters: initialFilters,
      selectedTripId: hasSupabaseConfig() ? null : (mockTrips[0]?.id ?? null),
      actions: {
        setLanguage: (language) => set({ language }),
        setFilters: (filters) =>
          set((state) => ({
            rideFilters: { ...state.rideFilters, ...filters },
          })),
        clearAuthError: () =>
          set((state) => ({
            auth: { ...state.auth, authError: null },
          })),
        login: async (email, _password) => {
          const normalizedEmail = email.trim().toLowerCase();
          const profile = get().profiles.find(
            (item) => item.email.toLowerCase() === normalizedEmail,
          );

          if (!profile) {
            set((state) => ({
              auth: {
                ...state.auth,
                authError: "No account found. Please register with your email.",
              },
            }));
            return false;
          }

          set({
            currentProfile: profile,
            auth: {
              userId: profile.id,
              email: profile.email,
              phone: profile.phone,
              role: profile.role,
              verificationStatus: profile.is_verified ? "verified" : "pending",
              fullName: profile.full_name,
              isAuthenticated: true,
              authError: null,
            },
            selectedTripId: get().selectedTripId ?? get().trips[0]?.id ?? null,
          });

          return true;
        },
        register: async (input) => {
          const profile: Profile = {
            id: createId("profile"),
            full_name: input.fullName,
            email: input.email.trim().toLowerCase(),
            phone: input.phone,
            role: input.role,
            university_id_image: input.universityIdImage,
            driver_license_image: input.driverLicenseImage ?? null,
            is_verified: false,
            rating: 0,
            created_at: new Date().toISOString(),
          };

          set((state) => ({
            profiles: [profile, ...state.profiles],
            adminReviews: [
              {
                ...profile,
                documentPreview:
                  input.role === "driver"
                    ? (input.driverLicenseImage ?? input.universityIdImage)
                    : input.universityIdImage,
              },
              ...state.adminReviews,
            ],
            currentProfile: profile,
            auth: {
              userId: profile.id,
              email: profile.email,
              phone: profile.phone,
              role: profile.role,
              verificationStatus: "pending",
              fullName: profile.full_name,
              isAuthenticated: true,
              authError: null,
            },
          }));

          return true;
        },
        logout: () =>
          set({
            auth: demoAuth,
            currentProfile: null,
          }),
        syncCurrentVerification: () =>
          set((state) => {
            const profile = state.profiles.find(
              (item) => item.id === state.auth.userId,
            );
            if (!profile) {
              return state;
            }

            return {
              auth: {
                ...state.auth,
                verificationStatus: profile.is_verified
                  ? "verified"
                  : "pending",
              },
              currentProfile: profile,
            };
          }),
        verifyProfile: (profileId, isVerified = true) =>
          set((state) => {
            const updatedProfiles = state.profiles.map((profile) =>
              profile.id === profileId
                ? { ...profile, is_verified: isVerified }
                : profile,
            );
            const updatedReviews = state.adminReviews.map((review) =>
              review.id === profileId
                ? { ...review, is_verified: isVerified }
                : review,
            );
            const current = state.auth.userId === profileId;

            return {
              profiles: updatedProfiles,
              adminReviews: updatedReviews,
              currentProfile: current
                ? (updatedProfiles.find((item) => item.id === profileId) ??
                  null)
                : state.currentProfile,
              auth: current
                ? {
                    ...state.auth,
                    verificationStatus: isVerified ? "verified" : "rejected",
                  }
                : state.auth,
            };
          }),
        suspendProfile: (profileId) =>
          set((state) => ({
            profiles: state.profiles.map((profile) =>
              profile.id === profileId
                ? { ...profile, is_verified: false }
                : profile,
            ),
            adminReviews: state.adminReviews.map((review) =>
              review.id === profileId
                ? { ...review, is_verified: false }
                : review,
            ),
          })),
        createTrip: async (input) => {
          const language = get().language;
          const auth = get().auth;
          if (!auth.isAuthenticated || !auth.userId) {
            throw new Error("You must be logged in to create a trip.");
          }

          const profile = get().profiles.find(
            (item) => item.id === auth.userId,
          );
          if (!profile) {
            throw new Error("Profile not found.");
          }

          const vehicle = get().vehicles.find(
            (item) => item.driver_id === auth.userId,
          );
          const pickupPoint = getPickupPointByName(input.pickupPoint);
          const departureTime =
            input.departureTime ??
            `${input.departureDate}T${input.departureHour}`;
          const trip: Trip = {
            id: createId("trip"),
            driver_id: auth.userId,
            driver_name: profile.full_name,
            driver_rating: profile.rating,
            car_model: vehicle?.car_model ?? "University shuttle",
            license_plate: vehicle?.license_plate ?? "Pending",
            car_image: vehicle?.car_image,
            destination: input.destination,
            pickup_point: input.pickupPoint,
            departure_time: departureTime,
            available_seats: input.availableSeats,
            price_per_seat: input.pricePerSeat,
            trip_status: "scheduled",
            route_notes: input.routeNotes,
            coordinates: {
              pickup: pickupPoint.coordinates,
              destination: pickupPoints[4].coordinates,
              liveDriver: pickupPoint.coordinates,
            },
          };

          set((state) => ({
            trips: [trip, ...state.trips],
            selectedTripId: trip.id,
            notifications: [
              createNotification(
                auth.userId ?? "system",
                t(language, "createTrip.createdTitle"),
                t(language, "createTrip.createdBody", {
                  destination: input.destination,
                }),
              ),
              ...state.notifications,
            ],
          }));

          return trip.id;
        },
        updateTrip: (tripId, input) =>
          set((state) => ({
            trips: state.trips.map((trip) =>
              trip.id === tripId
                ? {
                    ...trip,
                    ...input,
                    trip_status: input.trip_status ?? trip.trip_status,
                  }
                : trip,
            ),
          })),
        cancelTrip: (tripId) =>
          set((state) => {
            const language = state.language;
            const trip = state.trips.find((item) => item.id === tripId);
            if (!trip) {
              return state;
            }

            const affectedPassengerIds = Array.from(
              new Set(
                state.bookings
                  .filter((booking) => booking.trip_id === tripId)
                  .map((booking) => booking.passenger_id),
              ),
            );

            return {
              trips: state.trips.map((item) =>
                item.id === tripId
                  ? { ...item, trip_status: "cancelled" }
                  : item,
              ),
              bookings: state.bookings.map((booking) =>
                booking.trip_id === tripId &&
                booking.booking_status !== "cancelled"
                  ? { ...booking, booking_status: "cancelled" }
                  : booking,
              ),
              notifications: [
                ...affectedPassengerIds.map((passengerId) =>
                  createNotification(
                    passengerId,
                    t(language, "tripNotifications.cancelledTitle"),
                    t(language, "tripNotifications.cancelledBody", {
                      destination: trip.destination,
                    }),
                  ),
                ),
                ...state.notifications,
              ],
            };
          }),
        requestBooking: async (tripId, passengerId, passengerName) => {
          const language = get().language;
          const auth = get().auth;
          if (auth.verificationStatus !== "verified") {
            throw new Error("Only verified university members can book rides.");
          }

          const trip = get().trips.find((item) => item.id === tripId);
          if (!trip) {
            return null;
          }

          if (trip.available_seats <= 0) {
            throw new Error("No seats available for this trip.");
          }

          const booking: Booking = {
            id: createId("booking"),
            trip_id: tripId,
            passenger_id: passengerId,
            passenger_name: passengerName ?? "Passenger",
            booking_status: "pending",
            created_at: new Date().toISOString(),
          };

          const requesterRole =
            auth.role === "student"
              ? t(language, "register.role.student")
              : auth.role === "professor"
                ? t(language, "register.role.professor")
                : auth.role === "worker"
                  ? t(language, "register.role.worker")
                  : auth.role === "driver"
                    ? t(language, "register.role.driver")
                    : t(language, "common.member");

          set((state) => ({
            bookings: [booking, ...state.bookings],
            notifications: [
              createNotification(
                passengerId,
                t(language, "bookingNotifications.sentTitle"),
                t(language, "bookingNotifications.sentBody", {
                  destination: trip.destination,
                }),
              ),
              createNotification(
                trip.driver_id,
                t(language, "bookingNotifications.requestTitle"),
                t(language, "bookingNotifications.requestBody", {
                  name: passengerName ?? "Passenger",
                  role: requesterRole,
                  destination: trip.destination,
                }),
              ),
              ...state.notifications,
            ],
          }));

          return booking.id;
        },
        respondToBooking: (bookingId, status) =>
          set((state) => {
            const booking = state.bookings.find(
              (item) => item.id === bookingId,
            );
            if (!booking) {
              return state;
            }

            const trip = state.trips.find(
              (item) => item.id === booking.trip_id,
            );

            const bookings = state.bookings.map((item) =>
              item.id === bookingId
                ? ({ ...item, booking_status: status } as Booking)
                : item,
            );
            const trips =
              status === "accepted"
                ? state.trips.map((trip) =>
                    trip.id === booking.trip_id
                      ? {
                          ...trip,
                          available_seats: Math.max(
                            0,
                            trip.available_seats - 1,
                          ),
                        }
                      : trip,
                  )
                : state.trips;

            const acceptedTrip =
              status === "accepted"
                ? trips.find((trip) => trip.id === booking.trip_id)
                : null;

            const finalBookings =
              acceptedTrip && acceptedTrip.available_seats === 0
                ? bookings.map((item) =>
                    item.trip_id === booking.trip_id &&
                    item.id !== bookingId &&
                    item.booking_status === "pending"
                      ? ({ ...item, booking_status: "cancelled" } as Booking)
                      : item,
                  )
                : bookings;

            return {
              bookings: finalBookings,
              trips,
              notifications: [
                createNotification(
                  booking.passenger_id,
                  status === "accepted"
                    ? t(state.language, "bookingNotifications.acceptedTitle")
                    : "Booking rejected",
                  status === "accepted"
                    ? t(state.language, "bookingNotifications.acceptedBody", {
                        destination: trip?.destination ?? "your trip",
                      })
                    : "Your seat request was rejected. Try another ride.",
                ),
                ...state.notifications,
              ],
            };
          }),
        cancelBooking: (bookingId) =>
          set((state) => {
            const language = state.language;
            const booking = state.bookings.find(
              (item) => item.id === bookingId,
            );
            if (!booking) {
              return state;
            }

            const trip = state.trips.find(
              (item) => item.id === booking.trip_id,
            );

            const bookings = state.bookings.map((item) =>
              item.id === bookingId
                ? ({ ...item, booking_status: "cancelled" } as Booking)
                : item,
            );
            const trips =
              booking.booking_status === "accepted"
                ? state.trips.map((trip) =>
                    trip.id === booking.trip_id
                      ? {
                          ...trip,
                          available_seats: trip.available_seats + 1,
                        }
                      : trip,
                  )
                : state.trips;

            return {
              bookings,
              trips,
              notifications: [
                createNotification(
                  trip?.driver_id ?? "system",
                  t(language, "tripNotifications.bookingCancelledTitle"),
                  t(language, "tripNotifications.bookingCancelledBody", {
                    passenger: booking.passenger_name,
                    destination:
                      trip?.destination ?? t(language, "common.unknown"),
                  }),
                ),
                ...state.notifications,
              ],
            };
          }),
        sendMessage: (payload) =>
          set((state) => ({
            messages: [
              {
                id: createId("message"),
                sender_id: payload.sender_id,
                receiver_id: payload.receiver_id,
                trip_id: payload.trip_id,
                message: payload.message,
                created_at: new Date().toISOString(),
              },
              ...state.messages,
            ],
          })),
        addNotification: (notification) =>
          set((state) => ({
            notifications: [
              {
                id: createId("notification"),
                created_at: new Date().toISOString(),
                ...notification,
              },
              ...state.notifications,
            ],
          })),
        markNotificationRead: (notificationId) =>
          set((state) => ({
            notifications: state.notifications.map((notification) =>
              notification.id === notificationId
                ? { ...notification, read_status: "read" }
                : notification,
            ),
          })),
        createEmergencyAlert: (alert) =>
          set((state) => ({
            emergencyAlerts: [
              {
                id: createId("alert"),
                created_at: new Date().toISOString(),
                ...alert,
              },
              ...state.emergencyAlerts,
            ],
            notifications: [
              {
                id: createId("notification"),
                user_id: alert.user_id,
                title: "SOS alert sent",
                body: "Your emergency signal was recorded and shared.",
                read_status: "unread",
                created_at: new Date().toISOString(),
              },
              ...state.notifications,
            ],
          })),
        setDriverLocation: (tripId, location) =>
          set((state) => ({
            trips: state.trips.map((trip) =>
              trip.id === tripId
                ? {
                    ...trip,
                    coordinates: { ...trip.coordinates, liveDriver: location },
                  }
                : trip,
            ),
          })),
        rateDriver: (driverId, rating) =>
          set((state) => ({
            profiles: state.profiles.map((profile) =>
              profile.id === driverId
                ? {
                    ...profile,
                    rating: Number(((profile.rating + rating) / 2).toFixed(2)),
                  }
                : profile,
            ),
          })),
        selectTrip: (tripId) => set({ selectedTripId: tripId }),
      },
    }),
    {
      name: "uniride-store",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        auth: state.auth,
        language: state.language,
        currentProfile: state.currentProfile,
        rideFilters: state.rideFilters,
        selectedTripId: state.selectedTripId,
      }),
      onRehydrateStorage: () => () => {
        if (!useUniRideStore.getState().hasHydrated) {
          useUniRideStore.setState({ hasHydrated: true });
        }
      },
    },
  ),
);

useUniRideStore.persist.onFinishHydration(() => {
  if (!useUniRideStore.getState().hasHydrated) {
    useUniRideStore.setState({ hasHydrated: true });
  }
});

if (useUniRideStore.persist.hasHydrated()) {
  if (!useUniRideStore.getState().hasHydrated) {
    useUniRideStore.setState({ hasHydrated: true });
  }
}

export function useAppActions() {
  return useUniRideStore((state) => state.actions);
}

export function useCurrentProfile() {
  return useUniRideStore((state) => state.currentProfile);
}
