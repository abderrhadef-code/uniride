import { pickupPoints } from "@/constants/uniride";
import { useUniRideStore } from "@/store/use-uniride-store";
import type { GeoPoint } from "@/types/domain";

export function listPickupPoints() {
  return pickupPoints;
}

export function updateDriverLocation(tripId: string, location: GeoPoint) {
  useUniRideStore.getState().actions.setDriverLocation(tripId, location);
}

export function getLiveDriverLocation(tripId: string) {
  return (
    useUniRideStore.getState().trips.find((trip) => trip.id === tripId)
      ?.coordinates.liveDriver ?? null
  );
}
