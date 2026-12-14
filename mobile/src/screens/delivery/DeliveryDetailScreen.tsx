import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Linking, Platform, ScrollView, Text, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useFetch } from '../../lib/useFetch';
import { api } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { getRoute } from '../../lib/geo';
import * as share from '../../lib/locationShare';
import { LatLng, Order } from '../../lib/types';
import OSMMap from '../../components/OSMMap';
import { Button, Card, ErrorBox, Loader, StatusPill } from '../../components/ui';
import { colors, font, radius, shadow } from '../../theme';

export default function DeliveryDetailScreen() {
  const { params } = useRoute<any>();
  const { data, setData, loading, error, reload } = useFetch<{ order: Order }>(`/orders/${params.id}`);
  const [sharing, setSharing] = useState<{ mode: string; last: LatLng | null }>({ mode: 'off', last: null });
  const [route, setRoute] = useState<[number, number][]>([]);
  const [busy, setBusy] = useState(false);
  const order = data?.order;

  useEffect(() => share.subscribe(setSharing), []);
  useEffect(() => {
    const s = getSocket();
    const on = (o: Order) => o._id === params.id && setData({ order: o });
    s?.on('order:updated', on);
    return () => { s?.off('order:updated', on); };
  }, [params.id]);
  useEffect(() => {
    if (order) getRoute(order.kitchen.address, order.address).then((r) => setRoute(r.coords)).catch(() => setRoute([]));
  }, [order?._id]);

  const markers = useMemo(() => {
    if (!order) return [];
    const m: any[] = [{ ...order.kitchen.address, emoji: '🍲', color: colors.accent, label: 'Pickup' }, { ...order.address, emoji: '🏠', color: colors.primary, label: 'Drop' }];
    if (sharing.last) m.push({ ...sharing.last, emoji: '🛵', color: colors.info, label: 'You' });
    return m;
  }, [order, sharing.last]);

  const alertMsg = (m: string) => (Platform.OS === 'web' ? window.alert(m) : Alert.alert(m));
  const move = async (status: 'picked_up' | 'delivered') => {
    setBusy(true);
    try {
      const r = await api(`/delivery/orders/${params.id}/status`, { method: 'PATCH', body: { status } });
      setData({ order: r.order });
      if (status === 'delivered') share.stop();
    } catch (e: any) { alertMsg(e.message); } finally { setBusy(false); }
  };

  if (loading) return <Loader />;
  if (error || !order) return <ErrorBox message={error || 'Not found'} onRetry={reload} />;
  const active = ['ready', 'picked_up'].includes(order.status);
  const nav = (p: LatLng) => Linking.openURL(`https://www.openstreetmap.org/directions?route=;${p.lat},${p.lng}#map=16/${p.lat}/${p.lng}`);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
      <OSMMap markers={markers} route={route} fitKey={order._id} style={{ height: 300 }} />
      <View style={{ backgroundColor: '#fff', margin: 18, marginTop: -24, borderRadius: radius.lg, padding: 18, ...shadow }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={font.h2}>#{order.code}</Text><StatusPill status={order.status} />
        </View>

        <View style={{ marginTop: 16, padding: 14, borderRadius: radius.md, backgroundColor: sharing.mode === 'off' ? colors.bg : colors.primarySoft }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name={sharing.mode === 'off' ? 'location-outline' : 'radio'} size={20} color={sharing.mode === 'off' ? colors.muted : colors.primary} />
            <Text style={[font.h3, { marginLeft: 8, flex: 1 }]}>{sharing.mode === 'off' ? 'Live location is off' : sharing.mode === 'gps' ? 'Sharing live GPS' : 'Demo ride running'}</Text>
          </View>
          {sharing.last && <Text style={[font.small, { marginTop: 4 }]}>{sharing.last.lat.toFixed(5)}, {sharing.last.lng.toFixed(5)}</Text>}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            {sharing.mode === 'off' ? (
              <>
                <Button small title="Share GPS" icon="navigate" style={{ flex: 1 }} disabled={!active && order.status !== 'accepted' && order.status !== 'preparing'}
                  onPress={() => share.startGps().catch((e) => alertMsg(e.message))} />
                <Button small variant="outline" title="Demo ride" icon="play" style={{ flex: 1 }} disabled={!route.length || !active}
                  onPress={() => share.startSimulation(route)} />
              </>
            ) : <Button small variant="danger" title="Stop sharing" icon="stop" style={{ flex: 1 }} onPress={share.stop} />}
          </View>
        </View>

        {order.status === 'ready' && <Button title="Picked up from kitchen" icon="bag-check" loading={busy} onPress={() => move('picked_up')} style={{ marginTop: 16 }} />}
        {order.status === 'picked_up' && <Button title={order.paymentMethod === 'cod' ? `Delivered • cash ₹${order.pricing.total.toFixed(2)} collected` : 'Mark delivered'} icon="home" loading={busy} onPress={() => move('delivered')} style={{ marginTop: 16 }} />}
        {['accepted', 'preparing'].includes(order.status) && <Text style={[font.small, { marginTop: 14, textAlign: 'center' }]}>The kitchen is still preparing this order. Head to the pickup point.</Text>}
      </View>

      {[['restaurant', 'Pickup', order.kitchen.name, order.kitchen.address], ['home', 'Drop', order.customer.name, order.address]].map(([icon, label, name, addr]: any) => (
        <Card key={label} style={{ marginHorizontal: 18, marginBottom: 12, flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name={icon} size={22} color={label === 'Pickup' ? colors.accent : colors.primary} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={font.small}>{label}</Text>
            <Text style={font.h3}>{name}</Text>
            <Text style={font.small} numberOfLines={2}>{addr.line}</Text>
          </View>
          <Button small variant="ghost" icon="map" title="Route" onPress={() => nav(addr)} />
        </Card>
      ))}
      <Card style={{ marginHorizontal: 18 }}>
        <Text style={font.h3}>Items</Text>
        {order.items.map((i, k) => <Text key={k} style={[font.body, { marginTop: 4 }]}>{i.qty} × {i.name}</Text>)}
        {!!order.note && <Text style={[font.small, { marginTop: 8 }]}>Note: {order.note}</Text>}
        {order.customer.phone && <Button small variant="outline" icon="call" title="Call customer" style={{ marginTop: 12 }} onPress={() => Linking.openURL(`tel:${order.customer.phone}`)} />}
      </Card>
    </ScrollView>
  );
}
