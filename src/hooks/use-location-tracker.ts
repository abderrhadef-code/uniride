import * as Location from "expo-location";
import { useEffect, useRef, useState } from "react";

import type { GeoPoint } from "@/types/domain";

export function useLocationTracker(enabled = false) {
  const [location, setLocation] = useState<GeoPoint | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => {
    let mounted = true;

    async function start() {
      if (!enabled) {
        return;
      }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (!mounted) {
        return;
      }

      if (status !== "granted") {
        setPermissionGranted(false);
        setErrorMessage("Location permission is required for live tracking.");
        return;
      }

      setPermissionGranted(true);
      const current = await Location.getCurrentPositionAsync({});
      if (!mounted) {
        return;
      }

      setLocation({
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
      });

      subscriptionRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 20,
        },
        (nextPosition) => {
          setLocation({
            latitude: nextPosition.coords.latitude,
            longitude: nextPosition.coords.longitude,
          });
        },
      );
    }

    start().catch((error: Error) => setErrorMessage(error.message));

    return () => {
      mounted = false;
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
    };
  }, [enabled]);

  return {
    location,
    permissionGranted,
    errorMessage,
  };
}
