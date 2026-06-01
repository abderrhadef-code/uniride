import { useLocalSearchParams } from "expo-router";
import { BookingRequestsScreen } from "../src/screens";

export default function BookingRequestsRoute() {
  const params = useLocalSearchParams<{ tripId?: string }>();

  return <BookingRequestsScreen tripId={params.tripId} />;
}
