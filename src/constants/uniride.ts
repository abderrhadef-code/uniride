import type { PickupPoint } from "@/types/domain";

export const universityBrand = {
  name: "UniRide",
  tagline: "Verified campus carpools for Annaba",
  primary: "#1456D1",
  primaryDark: "#0F3EA0",
  accent: "#2CC4FF",
  success: "#1BAA6A",
  warning: "#F4A51C",
  danger: "#E5484D",
  surface: "#F7FAFF",
  surfaceDark: "#0B1220",
  border: "#D8E4FF",
};

export const universityCampuses = [
  "University of Annaba - Sidi Achour",
  "University of Annaba - El Hadjar",
  "University campus center",
];

export const pickupPoints: PickupPoint[] = [
  {
    id: "berrahal",
    name: "Berrahal Stop",
    neighborhood: "Berrahal",
    description: "Convenient pickup near the main access road.",
    coordinates: { latitude: 36.8356, longitude: 7.4506 },
  },
  {
    id: "elbouni",
    name: "El Bouni Hub",
    neighborhood: "El Bouni",
    description: "Popular exchange point for campus commuters.",
    coordinates: { latitude: 36.8817, longitude: 7.7546 },
  },
  {
    id: "sidiamar",
    name: "Sidi Amar Center",
    neighborhood: "Sidi Amar",
    description: "Central stop for students living near the city center.",
    coordinates: { latitude: 36.8732, longitude: 7.7753 },
  },
  {
    id: "annabacenter",
    name: "Annaba Center",
    neighborhood: "Annaba Center",
    description: "City center meeting point with multiple route options.",
    coordinates: { latitude: 36.9029, longitude: 7.7659 },
  },
  {
    id: "sidiachour",
    name: "Sidi Achour Gate",
    neighborhood: "Sidi Achour",
    description: "Main campus-adjacent pickup for verified students.",
    coordinates: { latitude: 36.8787, longitude: 7.7756 },
  },
  {
    id: "elhadjar",
    name: "El Hadjar Station",
    neighborhood: "El Hadjar",
    description: "Reliable station pickup for shared rides.",
    coordinates: { latitude: 36.7761, longitude: 7.7361 },
  },
] as const;

export const dashboardHighlights = [
  { label: "Live users", value: "0" },
  { label: "Verified members", value: "0" },
  { label: "Active trips", value: "0" },
];
