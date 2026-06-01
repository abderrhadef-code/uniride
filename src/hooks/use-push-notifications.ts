import * as Notifications from "expo-notifications";
import { useEffect, useState } from "react";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export function usePushNotifications() {
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function register() {
      const { status: existingStatus } =
        await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (!mounted) {
        return;
      }

      setPermissionGranted(finalStatus === "granted");
      if (finalStatus !== "granted") {
        return;
      }

      const token = await Notifications.getExpoPushTokenAsync();
      if (mounted) {
        setExpoPushToken(token.data);
      }
    }

    register().catch(() => undefined);

    return () => {
      mounted = false;
    };
  }, []);

  return {
    expoPushToken,
    permissionGranted,
  };
}
