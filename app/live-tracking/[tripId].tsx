import { useLocalSearchParams } from "expo-router";

import { LiveTrackingScreen } from "../../src/screens";

export default function LiveTrackingRoute() {
  const params = useLocalSearchParams<{ tripId?: string }>();
  return <LiveTrackingScreen tripId={String(params.tripId ?? "")} />;
}
