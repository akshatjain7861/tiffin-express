import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { WebView as RNWebView } from 'react-native-webview';

// Typed loosely: react-native-webview's class types lag behind React 19 types.
const WebView = RNWebView as any;
import { MAP_HTML } from './mapHtml';
import type { MapProps } from './mapTypes';

export default function OSMMap({ markers, route, fitKey, style }: MapProps & { style?: ViewStyle }) {
  const ref = useRef<any>(null);
  const payload = JSON.stringify({ markers, route, fitKey });
  const send = () => ref.current?.injectJavaScript(`window.update ? window.update(${payload}) : (window.__pending = ${payload}); true;`);
  useEffect(send, [payload]);
  return (
    <View style={[styles.wrap, style]}>
      <WebView ref={ref} originWhitelist={['*']} source={{ html: MAP_HTML }} onLoadEnd={send} javaScriptEnabled style={{ flex: 1 }} />
    </View>
  );
}
const styles = StyleSheet.create({ wrap: { overflow: 'hidden', backgroundColor: '#eef2ec' } });
