import React, { useEffect, useRef } from 'react';
import { View, ViewStyle } from 'react-native';
import { MAP_HTML } from './mapHtml';
import type { MapProps } from './mapTypes';

// Web build: same Leaflet page in a same-origin iframe.
export default function OSMMap({ markers, route, fitKey, style }: MapProps & { style?: ViewStyle }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const data = { markers, route, fitKey };
  const send = () => {
    const w = ref.current?.contentWindow as any;
    if (!w) return;
    if (w.update) w.update(data); else w.__pending = data;
  };
  useEffect(send, [JSON.stringify(data)]);
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: '#eef2ec' }, style]}>
      {React.createElement('iframe', { ref, srcDoc: MAP_HTML, onLoad: send, style: { border: 0, width: '100%', height: '100%' }, title: 'map' })}
    </View>
  );
}
