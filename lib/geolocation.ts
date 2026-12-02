// Promise wrapper around the browser Geolocation API for cleaner check-in.

export interface GeoPosition {
  lat: number;
  lng: number;
  accuracy: number;
}

export class GeolocationError extends Error {}

export function isGeolocationSupported(): boolean {
  return typeof navigator !== "undefined" && !!navigator.geolocation;
}

// Great-circle distance in metres between two lat/lng points (Haversine).
export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// The last fix this tab obtained, so check-in/out can reuse one taken moments earlier.
let lastFix: { pos: GeoPosition; at: number } | null = null;

export function getCurrentPosition(timeoutMs = 15000, maximumAgeMs = 0): Promise<GeoPosition> {
  return new Promise<GeoPosition>((resolve, reject) => {
    if (!isGeolocationSupported()) {
      reject(new GeolocationError("Geolocation is not supported by this browser."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const pos = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        };
        lastFix = { pos, at: Date.now() };
        resolve(pos);
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          reject(new GeolocationError("Location permission was denied. Please allow location access to check in."));
        } else if (error.code === error.TIMEOUT) {
          reject(new GeolocationError("Timed out getting your location. Please try again."));
        } else {
          reject(new GeolocationError("Unable to determine your location. Please try again."));
        }
      },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: maximumAgeMs },
    );
  });
}

/**
 * A position for check-in/out: a fix from the last minute (e.g. the one taken when the check-in panel
 * opened) when it's accurate enough for a geofence, else a fresh one. A fresh high-accuracy fix can take
 * 5–15 s indoors, which is what made sliding to check in/out feel slow.
 */
export async function getRecentPosition(maxAgeMs = 60_000, maxAccuracyMeters = 100): Promise<GeoPosition> {
  const recent = lastFix;
  if (recent && Date.now() - recent.at <= maxAgeMs && recent.pos.accuracy <= maxAccuracyMeters) {
    return recent.pos;
  }
  // Let the browser hand back its own recent fix; only wait for a new one if that's too coarse.
  const cached = await getCurrentPosition(15000, maxAgeMs);
  return cached.accuracy <= maxAccuracyMeters ? cached : getCurrentPosition();
}
