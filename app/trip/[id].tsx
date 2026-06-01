import { useLocalSearchParams } from "expo-router";

import { TripDetailsScreen } from "../../src/screens";

export default function TripDetailsRoute() {
  const params = useLocalSearchParams<{ id?: string }>();
  return <TripDetailsScreen tripId={String(params.id ?? "")} />;
}
