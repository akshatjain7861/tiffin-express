import React, { useEffect, useState } from 'react';
import { FlatList, RefreshControl, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFetch } from '../../lib/useFetch';
import { api } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { Kitchen, Order } from '../../lib/types';
import { Button, Card, Chip, Empty, ErrorBox, Loader, StatusPill, VegDot } from '../../components/ui';
import { colors, font, rupee } from '../../theme';

const NEXT: Record<string, { status: string; label: string; icon: any }[]> = {
  placed: [{ status: 'accepted', label: 'Accept', icon: 'checkmark' }, { status: 'rejected', label: 'Reject', icon: 'close' }],
  accepted: [{ status: 'preparing', label: 'Start cooking', icon: 'flame' }],
  preparing: [{ status: 'ready', label: 'Mark ready', icon: 'bag-check' }],
};

export default function VendorOrdersScreen() {
  const [scope, setScope] = useState<'active' | 'past'>('active');
  const orders = useFetch<{ orders: Order[] }>(`/vendor/orders?scope=${scope}`, { refetchOnFocus: true });
  const stats = useFetch<{ ordersToday: number; revenueToday: number; pending: number }>('/vendor/stats', { refetchOnFocus: true });
  const kitchen = useFetch<{ kitchen: Kitchen }>('/vendor/kitchen');
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    const s = getSocket();
    const refresh = () => { orders.silent(); stats.silent(); };
    s?.on('order:new', refresh); s?.on('order:updated', refresh);
    return () => { s?.off('order:new', refresh); s?.off('order:updated', refresh); };
  }, [scope]);

  const move = async (o: Order, status: string) => {
    setBusy(o._id + status);
    try { await api(`/vendor/orders/${o._id}/status`, { method: 'PATCH', body: { status } }); orders.silent(); stats.silent(); } finally { setBusy(null); }
  };
  const k = kitchen.data?.kitchen;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={orders.data?.orders || []}
        keyExtractor={(o) => o._id}
        contentContainerStyle={{ padding: 18, paddingBottom: 30, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={orders.refreshing} onRefresh={() => { orders.refresh(); stats.silent(); }} tintColor={colors.primary} />}
        ListHeaderComponent={
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text style={font.small}>Kitchen dashboard</Text>
                <Text style={font.h1} numberOfLines={1}>{k?.name || '…'}</Text>
              </View>
              {k && (
                <View style={{ alignItems: 'center' }}>
                  <Switch value={k.isOpen} trackColor={{ true: colors.primary }} onValueChange={async (v) => { const r = await api('/vendor/kitchen', { method: 'PATCH', body: { isOpen: v } }); kitchen.setData(r); }} />
                  <Text style={{ fontSize: 11, fontWeight: '700', color: k.isOpen ? colors.primary : colors.muted }}>{k.isOpen ? 'OPEN' : 'CLOSED'}</Text>
                </View>
              )}
            </View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <Stat label="Orders today" value={String(stats.data?.ordersToday ?? '–')} icon="receipt" />
              <Stat label="Revenue today" value={stats.data ? rupee(stats.data.revenueToday) : '–'} icon="wallet" />
              <Stat label="New" value={String(stats.data?.pending ?? '–')} icon="notifications" highlight={!!stats.data?.pending} />
            </View>
            <View style={{ flexDirection: 'row', marginVertical: 16 }}>
              <Chip label="Active" active={scope === 'active'} onPress={() => setScope('active')} />
              <Chip label="Completed" active={scope === 'past'} onPress={() => setScope('past')} />
            </View>
          </View>
        }
        ListEmptyComponent={orders.loading ? <Loader /> : orders.error ? <ErrorBox message={orders.error} onRetry={orders.reload} /> :
          <Empty icon="restaurant-outline" title={scope === 'active' ? 'No active orders' : 'Nothing here yet'} text="New orders appear here instantly." />}
        renderItem={({ item: o }) => (
          <Card style={{ marginBottom: 14, borderLeftWidth: o.status === 'placed' ? 4 : 0, borderLeftColor: colors.accent }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={font.h3}>#{o.code}</Text>
              <StatusPill status={o.status} />
            </View>
            <Text style={[font.small, { marginTop: 3 }]}>{o.customer?.name} • {new Date(o.createdAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</Text>
            <View style={{ marginTop: 10 }}>
              {o.items.map((i, idx) => (
                <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 2 }}>
                  <VegDot veg={i.veg} /><Text style={{ marginLeft: 8, color: colors.text, flex: 1 }}>{i.qty} × {i.name}</Text>
                </View>
              ))}
              {!!o.note && <Text style={{ marginTop: 6, color: '#8A6A00', backgroundColor: colors.accentSoft, padding: 8, borderRadius: 8, fontSize: 12 }}>Note: {o.note}</Text>}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border }}>
              <View>
                <Text style={{ fontWeight: '800', color: colors.text }}>{rupee(o.pricing.total)}</Text>
                <Text style={font.small}>{o.deliveryPartner ? `Rider: ${o.deliveryPartner.name}` : o.paymentMethod.toUpperCase()}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {(NEXT[o.status] || []).map((n) => (
                  <Button key={n.status} small title={n.label} icon={n.icon} variant={n.status === 'rejected' ? 'outline' : 'primary'} loading={busy === o._id + n.status} onPress={() => move(o, n.status)} />
                ))}
              </View>
            </View>
          </Card>
        )}
      />
    </SafeAreaView>
  );
}

const Stat = ({ label, value, icon, highlight }: { label: string; value: string; icon: any; highlight?: boolean }) => (
  <Card style={{ flex: 1, padding: 12, backgroundColor: highlight ? colors.accentSoft : '#fff' }}>
    <Ionicons name={icon} size={18} color={highlight ? '#B7791F' : colors.primary} />
    <Text style={{ fontSize: 18, fontWeight: '900', color: colors.text, marginTop: 6 }}>{value}</Text>
    <Text style={[font.small, { fontSize: 11 }]}>{label}</Text>
  </Card>
);
