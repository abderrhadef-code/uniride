import { Redirect } from "expo-router";

import { useCurrentProfile } from "@/store/use-uniride-store";
import { DriverDashboardScreen } from "../../src/screens";

export default function DriverDashboardRoute() {
  const profile = useCurrentProfile();

  if (profile?.role !== "driver") {
    return <Redirect href="/" />;
  }

  return <DriverDashboardScreen />;
}
