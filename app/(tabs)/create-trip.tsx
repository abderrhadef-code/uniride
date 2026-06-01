import { Redirect } from "expo-router";

import { useCurrentProfile } from "@/store/use-uniride-store";
import { CreateTripScreen } from "../../src/screens";

export default function CreateTripRoute() {
  const profile = useCurrentProfile();

  if (profile?.role !== "driver") {
    return <Redirect href="/trips-history" />;
  }

  return <CreateTripScreen />;
}
