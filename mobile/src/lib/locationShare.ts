import * as Location from 'expo-location';
import { getSocket } from './socket';
import { LatLng } from './types';

// Shares the rider's position over Socket.IO. Lives outside React so it keeps running across screens.
type Mode = 'off' | 'gps' | 'sim';
let mode: Mode = 'off';
let sub: Location.LocationSubscription | null = null;
let simTimer: any = null;
let last: LatLng | null = null;
const listeners = new Set<(s: { mode: Mode; last: LatLng | null }) => void>();
const notify = () => listeners.forEach((l) => l({ mode, last }));

function send(p: LatLng) {
  last = p;
  getSocket()?.emit('delivery:location', p);
  notify();
}

export async function startGps() {
  stop();
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') throw new Error('Location permission is needed to share your live location');
  mode = 'gps';
  sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 4000, distanceInterval: 15 }, (pos) =>
    send({ lat: pos.coords.latitude, lng: pos.coords.longitude }));
  notify();
}

// Demo mode: drives along a route polyline so you can test tracking without leaving your desk.
export function startSimulation(path: [number, number][], stepMs = 1500) {
  stop();
  if (!path.length) return;
  mode = 'sim';
  let i = 0;
  const tick = () => {
    const [lat, lng] = path[Math.min(i, path.length - 1)];
    send({ lat, lng });
    i += Math.max(1, Math.floor(path.length / 40));
    if (i >= path.length + Math.floor(path.length / 40)) stop();
  };
  tick();
  simTimer = setInterval(tick, stepMs);
  notify();
}

export function stop() {
  sub?.remove(); sub = null;
  clearInterval(simTimer); simTimer = null;
  mode = 'off';
  notify();
}

export function subscribe(fn: (s: { mode: Mode; last: LatLng | null }) => void) {
  listeners.add(fn); fn({ mode, last });
  return () => { listeners.delete(fn); };
}
