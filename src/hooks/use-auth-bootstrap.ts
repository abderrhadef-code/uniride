import { useEffect, useRef } from "react";

import { bootstrapUniversitySession } from "@/services";
import { useUniRideStore } from "@/store/use-uniride-store";

export function useAuthBootstrap() {
  const hasHydrated = useUniRideStore((state) => state.hasHydrated);
  const authBootstrapComplete = useUniRideStore(
    (state) => state.authBootstrapComplete,
  );
  const startedRef = useRef(false);

  useEffect(() => {
    if (!hasHydrated || authBootstrapComplete || startedRef.current) {
      return;
    }

    startedRef.current = true;

    bootstrapUniversitySession().finally(() => {
      startedRef.current = false;
    });
  }, [authBootstrapComplete, hasHydrated]);
}
