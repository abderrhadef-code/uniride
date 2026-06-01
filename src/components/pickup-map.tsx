import { useEffect, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";
import { Card, Text } from "react-native-paper";

import { universityBrand } from "@/constants/uniride";
import type { GeoPoint } from "@/types/domain";

type PickupMapProps = {
  pickup: GeoPoint;
  destination: GeoPoint;
  liveDriver?: GeoPoint | null;
};

export function PickupMap({ pickup, destination, liveDriver }: PickupMapProps) {
  const [routeCoordinates, setRouteCoordinates] = useState<GeoPoint[] | null>(
    null,
  );

  useEffect(() => {
    let isCancelled = false;

    const loadRoadRoute = async () => {
      try {
        const start = `${pickup.longitude},${pickup.latitude}`;
        const end = `${destination.longitude},${destination.latitude}`;
        const response = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${start};${end}?overview=full&geometries=geojson`,
        );

        if (!response.ok) {
          throw new Error(`Route API failed: ${response.status}`);
        }

        const data = (await response.json()) as {
          routes?: { geometry?: { coordinates?: number[][] } }[];
        };

        const coordinates = data.routes?.[0]?.geometry?.coordinates ?? [];
        const mapped = coordinates
          .map(([longitude, latitude]) => ({ latitude, longitude }))
          .filter(
            (point) =>
              Number.isFinite(point.latitude) &&
              Number.isFinite(point.longitude),
          );

        if (!isCancelled) {
          setRouteCoordinates(mapped.length > 1 ? mapped : null);
        }
      } catch {
        if (!isCancelled) {
          setRouteCoordinates(null);
        }
      }
    };

    void loadRoadRoute();

    return () => {
      isCancelled = true;
    };
  }, [
    pickup.latitude,
    pickup.longitude,
    destination.latitude,
    destination.longitude,
  ]);

  if (Platform.OS === "web") {
    return (
      <Card style={styles.webFallback}>
        <Card.Content style={styles.webContent}>
          <Text variant="titleMedium" style={styles.title}>
            Map preview
          </Text>
          <Text variant="bodyMedium" style={styles.text}>
            Pickup: {pickup.latitude.toFixed(4)}, {pickup.longitude.toFixed(4)}
          </Text>
          <Text variant="bodyMedium" style={styles.text}>
            Destination: {destination.latitude.toFixed(4)},{" "}
            {destination.longitude.toFixed(4)}
          </Text>
          {liveDriver ? (
            <Text variant="bodyMedium" style={styles.text}>
              Driver: {liveDriver.latitude.toFixed(4)},{" "}
              {liveDriver.longitude.toFixed(4)}
            </Text>
          ) : null}
        </Card.Content>
      </Card>
    );
  }

  const region = {
    latitude: liveDriver?.latitude ?? pickup.latitude,
    longitude: liveDriver?.longitude ?? pickup.longitude,
    latitudeDelta: 0.06,
    longitudeDelta: 0.06,
  };

  return (
    <View style={styles.mapWrapper}>
      <MapView style={styles.map} initialRegion={region}>
        <Marker
          coordinate={pickup}
          title="Pickup point"
          pinColor={universityBrand.primary}
        />
        <Marker
          coordinate={destination}
          title="Destination"
          pinColor={universityBrand.success}
        />
        {liveDriver ? (
          <Marker
            coordinate={liveDriver}
            title="Live driver"
            pinColor={universityBrand.danger}
          />
        ) : null}
        <Polyline
          coordinates={routeCoordinates ?? [pickup, destination]}
          strokeColor={universityBrand.primary}
          strokeWidth={4}
        />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  mapWrapper: {
    height: 280,
    borderRadius: 24,
    overflow: "hidden",
  },
  map: {
    flex: 1,
  },
  webFallback: {
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
  },
  webContent: {
    gap: 8,
  },
  title: {
    color: universityBrand.primaryDark,
    fontWeight: "800",
  },
  text: {
    color: "#5B6B86",
  },
});
