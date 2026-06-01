import { Redirect } from "expo-router";

import { useCurrentProfile } from "@/store/use-uniride-store";
import { VehicleScreen } from "../../src/screens";

export default function VehicleRoute() {
  const profile = useCurrentProfile();

  if (profile?.role !== "driver") {
    return <Redirect href="/" />;
  }

  return <VehicleScreen />;
}
