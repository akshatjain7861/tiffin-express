import React, { useEffect, useMemo, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useFetch } from '../../lib/useFetch';
import { getSocket } from '../../lib/socket';
import { api } from '../../lib/api';
import { distanceKm, getRoute } from '../../lib/geo';
import { LatLng, Order } from '../../lib/types';
import OSMMap from '../../components/OSMMap';
import { Button, Card, ErrorBox, Loader, StatusPill, VegDot } from '../../components/ui';
import { colors, FLOW, font, radius, rupee, shadow, STATUS_META } from '../../theme';

const HEADLINE: Record<string, string> = {
  placed: 'Waiting for the kitchen to accept', accepted: 'Kitchen accepted your order', preparing: 'Your tiffin is being cooked',
  ready: 'Packed and waiting for the rider', picked_up: 'Rider is on the way', delivered: 'Delivered. Enjoy your meal!',
  rejected: 'The kitchen could not take this order', cancelled: 'Order cancelled',
};

export default function TrackScreen() {
  const { params } = useRoute<any>();
  const { data, setData, loading, error, reload } = useFetch<{ order: Order }>(`/orders/${params.id}`);
  const [driver, setDriver] = useState<LatLng | null>(null);
  const [route, setRoute] = useState<[number, number][]>([]);
  const [live, setLive] = useState(false);
  const order = data?.order;

  useEffect(() => {
    const s = getSocket();
    if (!s) return;
    const join = () => s.emit('order:join', params.id, (r: any) => { setLive(!!r?.ok); if (r?.driverLocation?.lat) setDriver(r.driverLocation); });
    const onUpd = (o: Order) => o._id === params.id && setData({ order: o });
    const onLoc = (l: any) => l.orderId === params.id && setDriver({ lat: l.lat, lng: l.lng });
    join();
    s.on('connect', join); s.on('order:updated', onUpd); s.on('order:location', onLoc);
    return () => { s.emit('order:leave', params.id); s.off('connect', join); s.off('order:updated', onUpd); s.off('order:location', onLoc); };
  }, [params.id]);

  useEffect(() => { if (!driver && order?.driverLocation?.lat) setDriver(order.driverLocation); }, [order]);

  // Route: rider -> customer once picked up, otherwise kitchen -> customer. Coordinates are rounded so OSRM is hit rarely.
  const from = order?.status === 'picked_up' && driver ? driver : order?.kitchen.address;
  const fromKey = from ? `${from.lat.toFixed(3)},${from.lng.toFixed(3)}` : '';
  useEffect(() => {
    if (!order || !from) return;
    getRoute(from, order.address).then((r) => setRoute(r.coords)).catch(() => setRoute([]));
  }, [fromKey, order?._id]);

  const markers = useMemo(() => {
    if (!order) return [];
    const m = [
      { ...order.kitchen.address, emoji: '🍲', color: colors.accent, label: order.kitchen.name },
      { ...order.address, emoji: '🏠', color: colors.primary, label: 'You' },
    ];
    if (driver && ['ready', 'picked_up', 'accepted', 'preparing'].includes(order.status)) m.push({ ...driver, emoji: '🛵', color: colors.info, label: order.deliveryPartner?.name || 'Rider' } as any);
    return m;
  }, [order, driver]);

  if (loading) return <Loader label="Loading your order…" />;
  if (error || !order) return <ErrorBox message={error || 'Order not found'} onRetry={reload} />;

  const step = FLOW.indexOf(order.status);
  const done = ['delivered', 'rejected', 'cancelled'].includes(order.status);
  const km = driver && order.status === 'picked_up' ? distanceKm(driver, order.address) : null;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View>
        <OSMMap markers={markers} route={route} fitKey={order.status} style={{ height: 320 }} />
        {live && !done && <View style={styles.live}><View style={styles.liveDot} /><Text style={{ fontWeight: '800', fontSize: 11, color: colors.text }}>LIVE</Text></View>}
      </View>
      <View style={styles.sheet}>
        <StatusPill status={order.status} />
        <Text style={[font.h2, { marginTop: 10 }]}>{HEADLINE[order.status]}</Text>
        {km != null && <Text style={[font.small, { marginTop: 4 }]}>Rider is {km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`} away</Text>}

        {step >= 0 && (
          <View style={{ marginTop: 18 }}>
            {FLOW.map((s, i) => {
              const at = order.timeline.find((t) => t.status === s)?.at;
              const reached = i <= step;
              return (
                <View key={s} style={{ flexDirection: 'row' }}>
                  <View style={{ alignItems: 'center', width: 26 }}>
                    <View style={[styles.dot, reached && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
                      {reached && <Ionicons name="checkmark" size={11} color="#fff" />}
                    </View>
                    {i < FLOW.length - 1 && <View style={[styles.bar, i < step && { backgroundColor: colors.primary }]} />}
                  </View>
                  <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 14, marginLeft: 8 }}>
                    <Text style={{ fontWeight: reached ? '700' : '500', color: reached ? colors.text : colors.muted }}>{STATUS_META[s].label}</Text>
                    {at && <Text style={font.small}>{new Date(at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</Text>}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {order.deliveryPartner && !done && (
        <Card style={{ marginHorizontal: 18, marginTop: 14, flexDirection: 'row', alignItems: 'center' }}>
          <View style={styles.rider}><Ionicons name="bicycle" size={22} color={colors.info} /></View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={font.h3}>{order.deliveryPartner.name}</Text>
            <Text style={font.small}>Your delivery partner</Text>
          </View>
          {order.deliveryPartner.phone && <Button small variant="outline" icon="call" title="Call" onPress={() => Linking.openURL(`tel:${order.deliveryPartner!.phone}`)} />}
        </Card>
      )}

      <Card style={{ marginHorizontal: 18, marginTop: 14 }}>
        <Text style={font.h3}>{order.kitchen.name}</Text>
        <Text style={[font.small, { marginBottom: 10 }]}>Order #{order.code}</Text>
        {order.items.map((i, idx) => (
          <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}>
            <VegDot veg={i.veg} /><Text style={{ flex: 1, marginLeft: 8, color: colors.text }}>{i.qty} × {i.name}</Text><Text style={{ color: colors.text }}>{rupee(i.price * i.qty)}</Text>
          </View>
        ))}
        <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 10 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={font.small}>Delivery {order.pricing.deliveryFee ? rupee(order.pricing.deliveryFee) : 'FREE'} • GST ₹{order.pricing.taxes.toFixed(2)}</Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
          <Text style={font.h3}>Total ({order.paymentMethod === 'cod' ? 'Cash' : 'Online'} • {order.paymentStatus})</Text>
          <Text style={font.h3}>₹{order.pricing.total.toFixed(2)}</Text>
        </View>
      </Card>

      {order.status === 'placed' && (
        <Button variant="ghost" title="Cancel order" icon="close-circle-outline" style={{ marginTop: 10 }}
          onPress={async () => { const r = await api(`/orders/${order._id}/cancel`, { method: 'POST' }); setData({ order: r.order }); }} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sheet: { backgroundColor: '#fff', marginHorizontal: 18, marginTop: -26, borderRadius: radius.lg, padding: 18, ...shadow },
  live: { position: 'absolute', top: 14, right: 14, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, gap: 6, ...shadow },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.danger },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: colors.border, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  bar: { width: 2, flex: 1, backgroundColor: colors.border, minHeight: 14 },
  rider: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.infoSoft, alignItems: 'center', justifyContent: 'center' },
});
