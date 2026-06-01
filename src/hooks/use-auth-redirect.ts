import { usePathname, useRouter } from "expo-router";
import { useEffect, useRef } from "react";

import { useUniRideStore } from "@/store/use-uniride-store";

const authRoutes = ["/login", "/register"];
const protectedRoutes = [
  "/",
  "/create-trip",
  "/driver-dashboard",
  "/booking-requests",
  "/notifications",
  "/profile",
  "/sos",
];

export function useAuthRedirect() {
  const router = useRouter();
  const pathname = usePathname();
  const auth = useUniRideStore((state) => state.auth);
  const currentProfile = useUniRideStore((state) => state.currentProfile);
  const hasHydrated = useUniRideStore((state) => state.hasHydrated);
  const attemptedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!hasHydrated) return;
    if (!pathname) return;
    const isAdmin = Boolean(auth.role === "admin" || currentProfile?.is_admin);
    const isAuthRoute = authRoutes.includes(pathname);
    const isAdminRoute = pathname.startsWith("/admin");
    const isProtectedRoute = protectedRoutes.some(
      (route) =>
        pathname === route ||
        pathname.startsWith("/trip/") ||
        pathname.startsWith("/live-tracking/") ||
        isAdminRoute,
    );

    const safeReplace = (to: string) => {
      try {
        router.replace(to as Parameters<typeof router.replace>[0]);
      } catch {
        // navigation attempted too early; retry shortly after
        setTimeout(() => {
          try {
            router.replace(to as Parameters<typeof router.replace>[0]);
          } catch {
            // swallow - will be retried on next effect tick when ready
          }
        }, 50);
      }
    };

    // reset attempted redirect when pathname changes
    attemptedRef.current =
      attemptedRef.current === pathname ? attemptedRef.current : null;

    if (!auth.isAuthenticated && isProtectedRoute && pathname !== "/login") {
      if (attemptedRef.current !== "/login") {
        attemptedRef.current = "/login";
        safeReplace("/login");
      }
      return;
    }

    if (isAdminRoute && !isAdmin) {
      const target =
        auth.verificationStatus === "pending" ? "/verification-pending" : "/";

      if (attemptedRef.current !== target) {
        attemptedRef.current = target;
        safeReplace(target);
      }
      return;
    }

    if (isAdmin && pathname !== "/admin") {
      if (attemptedRef.current !== "/admin") {
        attemptedRef.current = "/admin";
        safeReplace("/admin");
      }
      return;
    }

    if (
      auth.isAuthenticated &&
      auth.verificationStatus === "pending" &&
      !isAdmin &&
      pathname !== "/verification-pending"
    ) {
      if (attemptedRef.current !== "/verification-pending") {
        attemptedRef.current = "/verification-pending";
        safeReplace("/verification-pending");
      }
      return;
    }

    if (
      auth.isAuthenticated &&
      auth.verificationStatus === "verified" &&
      isAuthRoute
    ) {
      const target = isAdmin ? "/admin" : "/";

      if (attemptedRef.current !== target) {
        attemptedRef.current = target;
        safeReplace(target);
      }
    }
  }, [
    auth.isAuthenticated,
    auth.verificationStatus,
    auth.role,
    hasHydrated,
    pathname,
    router,
    currentProfile?.is_admin,
  ]);
}
