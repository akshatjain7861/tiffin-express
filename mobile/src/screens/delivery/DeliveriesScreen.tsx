import React, { useEffect, useState } from 'react';
import { FlatList, RefreshControl, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../lib/useFetch';
import { api } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { Order } from '../../lib/types';
import { Card, Chip, Empty, ErrorBox, Loader, StatusPill } from '../../components/ui';
import { colors, font, rupee } from '../../theme';

export default function DeliveriesScreen() {
  const nav = useNavigation<any>();
  const { user, setUser } = useAuth();
  const [scope, setScope] = useState<'active' | 'past'>('active');
  const { data, loading, error, reload, refresh, refreshing, silent } = useFetch<{ orders: Order[] }>(`/delivery/orders?scope=${scope}`, { refetchOnFocus: true });

  useEffect(() => {
    const s = getSocket();
    s?.on('order:updated', silent);
    return () => { s?.off('order:updated', silent); };
  }, [scope]);

  const earnings = (data?.orders || []).reduce((s, o) => s + (o.pricing.deliveryFee || 20), 0);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={data?.orders || []}
        keyExtractor={(o) => o._id}
        contentContainerStyle={{ padding: 18, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          <View>
            <Card style={{ backgroundColor: user?.isOnline ? colors.primary : '#fff', flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="bicycle" size={30} color={user?.isOnline ? '#fff' : colors.muted} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[font.h3, { color: user?.isOnline ? '#fff' : colors.text }]}>{user?.isOnline ? 'You are online' : 'You are offline'}</Text>
                <Text style={{ fontSize: 12, color: user?.isOnline ? '#D8F0E3' : colors.muted }}>{user?.isOnline ? 'Kitchens can assign you new deliveries' : 'Go online to get deliveries'}</Text>
              </View>
              <Switch value={!!user?.isOnline} trackColor={{ true: colors.accent }} onValueChange={async (v) => { const r = await api('/delivery/online', { method: 'PATCH', body: { isOnline: v } }); setUser(r.user); }} />
            </Card>
            <View style={{ flexDirection: 'row', marginVertical: 16, alignItems: 'center' }}>
              <Chip label="Assigned" active={scope === 'active'} onPress={() => setScope('active')} />
              <Chip label="Delivered" active={scope === 'past'} onPress={() => setScope('past')} />
              {scope === 'past' && <Text style={[font.small, { marginLeft: 'auto' }]}>Earned ~{rupee(earnings)}</Text>}
            </View>
          </View>
        }
        ListEmptyComponent={loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> :
          <Empty icon="bicycle-outline" title={scope === 'active' ? 'No deliveries assigned' : 'No deliveries yet'} text="When a kitchen accepts an order, it is assigned to an online rider." />}
        renderItem={({ item: o }) => (
          <Card style={{ marginBottom: 14 }} onPress={() => nav.navigate('DeliveryDetail', { id: o._id })}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={font.h3}>#{o.code}</Text><StatusPill status={o.status} />
            </View>
            <View style={{ flexDirection: 'row', marginTop: 12 }}>
              <View style={{ alignItems: 'center', marginRight: 10 }}>
                <Ionicons name="restaurant" size={16} color={colors.accent} />
                <View style={{ width: 2, flex: 1, backgroundColor: colors.border, marginVertical: 3 }} />
                <Ionicons name="home" size={16} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: colors.text }}>{o.kitchen.name}</Text>
                <Text style={font.small} numberOfLines={1}>{o.kitchen.address.line}</Text>
                <Text style={{ fontWeight: '700', color: colors.text, marginTop: 10 }}>{o.customer.name}</Text>
                <Text style={font.small} numberOfLines={1}>{o.address.line}</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border }}>
              <Text style={font.small}>{o.paymentMethod === 'cod' && o.paymentStatus === 'pending' ? `Collect ₹${o.pricing.total.toFixed(2)} cash` : 'Prepaid'}</Text>
              <Text style={{ color: colors.primary, fontWeight: '800' }}>Open ›</Text>
            </View>
          </Card>
        )}
      />
    </SafeAreaView>
  );
}
