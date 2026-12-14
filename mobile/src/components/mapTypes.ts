export type MapMarker = { lat: number; lng: number; label?: string; emoji?: string; color?: string };
export type MapProps = { markers: MapMarker[]; route?: [number, number][]; fitKey?: string };
