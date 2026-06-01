import { z } from "zod";

export const roleSchema = z.enum(["student", "driver", "professor", "worker"]);

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const registerSchema = z
  .object({
    fullName: z.string().min(3, "Full name is required"),
    email: z.string().email("Enter a valid email"),
    phone: z.string().min(8, "Phone number is required"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    role: roleSchema,
    universityIdImage: z
      .string()
      .min(1, "Upload your university ID card image"),
    driverLicenseImage: z.string().optional(),
  })
  .superRefine((values, context) => {
    if (values.role === "driver" && !values.driverLicenseImage?.trim()) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["driverLicenseImage"],
        message: "Upload your driver license image",
      });
    }
  });

export const createTripSchema = z.object({
  destination: z.string().min(2, "Destination is required"),
  pickupPoint: z.string().min(2, "Pickup point is required"),
  departureDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Departure date is required"),
  departureHour: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Departure hour is required"),
  availableSeats: z.number().min(1).max(6),
  pricePerSeat: z.number().min(1),
  routeNotes: z.string().optional(),
});

export const vehicleSchema = z.object({
  carModel: z.string().min(2, "Car model is required"),
  licensePlate: z.string().min(2, "License plate is required"),
  carImage: z.string().optional(),
});

export const bookingSchema = z.object({
  message: z.string().max(250).optional(),
});

export const messageSchema = z.object({
  message: z.string().min(1, "Message cannot be empty"),
});

export const sosSchema = z.object({
  notes: z.string().optional(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type CreateTripFormValues = z.infer<typeof createTripSchema>;
export type VehicleFormValues = z.infer<typeof vehicleSchema>;
export type BookingFormValues = z.infer<typeof bookingSchema>;
export type MessageFormValues = z.infer<typeof messageSchema>;
export type SosFormValues = z.infer<typeof sosSchema>;
