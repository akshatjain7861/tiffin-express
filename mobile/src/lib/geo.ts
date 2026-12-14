import { api } from './api';
import { LatLng } from './types';

// The server proxies OSRM/Nominatim (with User-Agent + caching). We add a small client cache too.
const routeCache = new Map<string, { coords: [number, number][]; distanceM: number | null; durationS: number | null }>();

export async function getRoute(from: LatLng, to: LatLng) {
  const key = [from.lat, from.lng, to.lat, to.lng].map((n) => n.toFixed(3)).join(',');
  const hit = routeCache.get(key);
  if (hit) return hit;
  const r = await api(`/geo/route?fromLat=${from.lat}&fromLng=${from.lng}&toLat=${to.lat}&toLng=${to.lng}`);
  routeCache.set(key, r);
  return r as { coords: [number, number][]; distanceM: number | null; durationS: number | null };
}

export const searchPlaces = (q: string) => api<{ results: { line: string; lat: number; lng: number }[] }>(`/geo/search?q=${encodeURIComponent(q)}`);
export const reverseGeocode = (p: LatLng) => api<{ line: string; lat: number; lng: number }>(`/geo/reverse?lat=${p.lat}&lng=${p.lng}`);

export function distanceKm(a: LatLng, b: LatLng) {
  const R = 6371, dLat = ((b.lat - a.lat) * Math.PI) / 180, dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
