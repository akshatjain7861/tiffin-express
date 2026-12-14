import React, { useEffect, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useFetch } from '../../lib/useFetch';
import { getSocket } from '../../lib/socket';
import { api } from '../../lib/api';
import { Order, Subscription } from '../../lib/types';
import { Button, Card, Chip, Empty, ErrorBox, Loader, StatusPill, Thumb } from '../../components/ui';
import { colors, font, rupee } from '../../theme';

const ACTIVE = ['placed', 'accepted', 'preparing', 'ready', 'picked_up'];

export default function OrdersScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const [seg, setSeg] = useState<'orders' | 'subs'>(route.params?.seg || 'orders');
  useEffect(() => { if (route.params?.seg) setSeg(route.params.seg); }, [route.params?.seg]);
  const orders = useFetch<{ orders: Order[] }>('/orders/mine', { refetchOnFocus: true });
  const subs = useFetch<{ subscriptions: Subscription[] }>('/subscriptions/mine', { refetchOnFocus: true });

  // Live status changes for every order in the list.
  useEffect(() => {
    const s = getSocket();
    const on = (o: Order) => orders.setData((d) => d && ({ orders: d.orders.map((x) => (x._id === o._id ? o : x)) }));
    s?.on('order:updated', on);
    return () => { s?.off('order:updated', on); };
  }, []);

  const cur = seg === 'orders' ? orders : subs;
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingHorizontal: 18, paddingTop: 12 }}>
        <Text style={font.h1}>Your orders</Text>
        <View style={{ flexDirection: 'row', marginVertical: 14 }}>
          <Chip label="Orders" icon="receipt-outline" active={seg === 'orders'} onPress={() => setSeg('orders')} />
          <Chip label="Subscriptions" icon="calendar-outline" active={seg === 'subs'} onPress={() => setSeg('subs')} />
        </View>
      </View>
      {cur.loading ? <Loader /> : cur.error ? <ErrorBox message={cur.error} onRetry={cur.reload} /> : seg === 'orders' ? (
        <FlatList
          data={orders.data?.orders || []}
          keyExtractor={(o) => o._id}
          contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 30, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={orders.refreshing} onRefresh={orders.refresh} tintColor={colors.primary} />}
          ListEmptyComponent={<Empty icon="receipt-outline" title="No orders yet" text="Your tiffin orders will show up here." action={<Button small title="Order now" onPress={() => nav.navigate('Home')} />} />}
          renderItem={({ item: o }) => (
            <Card style={{ marginBottom: 14 }} onPress={() => nav.navigate('Track', { id: o._id })}>
              <View style={{ flexDirection: 'row' }}>
                <Thumb uri={o.kitchen?.image} size={56} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={font.h3}>{o.kitchen?.name}</Text>
                    <StatusPill status={o.status} />
                  </View>
                  <Text style={[font.small, { marginTop: 3 }]}>#{o.code} • {new Date(o.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</Text>
                  <Text style={[font.small, { marginTop: 6, color: colors.text }]} numberOfLines={1}>{o.items.map((i) => `${i.qty} × ${i.name}`).join(', ')}</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border }}>
                <Text style={{ fontWeight: '800', color: colors.text }}>{rupee(o.pricing.total)}</Text>
                {ACTIVE.includes(o.status)
                  ? <View style={{ flexDirection: 'row', alignItems: 'center' }}><Ionicons name="navigate-circle" size={18} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: '800', marginLeft: 4 }}>Track live</Text></View>
                  : <Text style={font.small}>View details</Text>}
              </View>
            </Card>
          )}
        />
      ) : (
        <FlatList
          data={subs.data?.subscriptions || []}
          keyExtractor={(s) => s._id}
          contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 30, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={subs.refreshing} onRefresh={subs.refresh} tintColor={colors.primary} />}
          ListEmptyComponent={<Empty icon="calendar-outline" title="No subscriptions" text="Pick a daily or weekly plan from any kitchen to save more." />}
          renderItem={({ item: s }) => (
            <Card style={{ marginBottom: 14 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={font.h3}>{s.planSnapshot.name}</Text>
                <View style={{ backgroundColor: s.status === 'active' ? colors.primarySoft : colors.accentSoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 }}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: s.status === 'active' ? colors.primary : '#8A6A00' }}>{s.status.toUpperCase()}</Text>
                </View>
              </View>
              <Text style={[font.small, { marginTop: 3 }]}>{s.kitchen.name} • {s.mealSlot} • {s.planSnapshot.durationDays} days</Text>
              <Text style={[font.small, { marginTop: 3 }]}>{new Date(s.startDate).toDateString()} → {new Date(s.endDate).toDateString()}</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
                <Text style={{ fontWeight: '800', color: colors.text }}>{rupee(s.total)}</Text>
                {['active', 'paused'].includes(s.status) && (
                  <Button small variant="outline" title={s.status === 'active' ? 'Pause' : 'Resume'} icon={s.status === 'active' ? 'pause' : 'play'}
                    onPress={async () => { await api(`/subscriptions/${s._id}`, { method: 'PATCH', body: { status: s.status === 'active' ? 'paused' : 'active' } }); subs.silent(); }} />
                )}
              </View>
            </Card>
          )}
        />
      )}
    </SafeAreaView>
  );
}
