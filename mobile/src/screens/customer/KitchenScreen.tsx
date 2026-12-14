import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFetch } from '../../lib/useFetch';
import { useCart } from '../../context/CartContext';
import { Kitchen, MenuItem, Plan } from '../../lib/types';
import { Card, Chip, ErrorBox, Loader, Stepper, Thumb, VegDot } from '../../components/ui';
import { colors, font, radius, rupee, shadow } from '../../theme';

export default function KitchenScreen() {
  const { params } = useRoute<any>();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const cart = useCart();
  const [tab, setTab] = useState<'menu' | 'plans'>(params?.tab || 'menu');
  const { data, loading, error, reload } = useFetch<{ kitchen: Kitchen; menu: MenuItem[]; plans: Plan[] }>(`/kitchens/${params.id}`);

  const groups = useMemo(() => {
    const g: Record<string, MenuItem[]> = {};
    (data?.menu || []).forEach((m) => { (g[m.category] ||= []).push(m); });
    return Object.entries(g);
  }, [data]);

  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox message={error || 'Not found'} onRetry={reload} />;
  const { kitchen, plans } = data;
  const cartHere = cart.kitchen?._id === kitchen._id && cart.count > 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <Image source={{ uri: kitchen.image }} style={{ width: '100%', height: 210 }} />
        <View style={styles.info}>
          <Text style={font.h1}>{kitchen.name}</Text>
          <Text style={[font.small, { marginTop: 4 }]}>{kitchen.cuisine.join(' • ')}</Text>
          <Text style={[font.body, { marginTop: 6, color: colors.muted }]}>{kitchen.tagline}</Text>
          <View style={styles.stats}>
            <Stat icon="star" value={kitchen.rating.toFixed(1)} label={`${kitchen.ratingCount}+ ratings`} />
            <Stat icon="time" value={`${kitchen.deliveryMins} min`} label="Delivery" />
            <Stat icon="location" value={kitchen.address.line.split(',')[1]?.trim() || 'Nearby'} label="Area" />
          </View>
        </View>

        <View style={{ flexDirection: 'row', paddingHorizontal: 18, marginTop: 18 }}>
          <Chip label="Menu" icon="restaurant-outline" active={tab === 'menu'} onPress={() => setTab('menu')} />
          <Chip label={`Subscription plans (${plans.length})`} icon="calendar-outline" active={tab === 'plans'} onPress={() => setTab('plans')} />
        </View>

        {tab === 'menu' ? groups.map(([cat, items]) => (
          <View key={cat} style={{ paddingHorizontal: 18 }}>
            <Text style={[font.h2, { marginTop: 22, marginBottom: 6 }]}>{cat}</Text>
            {items.map((m) => (
              <View key={m._id} style={[styles.item, !m.available && { opacity: 0.5 }]}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <VegDot veg={m.veg} />
                  <Text style={[font.h3, { marginTop: 6 }]}>{m.name}</Text>
                  <Text style={{ fontWeight: '700', marginTop: 3, color: colors.text }}>{rupee(m.price)}</Text>
                  <Text style={[font.small, { marginTop: 6, lineHeight: 17 }]} numberOfLines={2}>{m.description}</Text>
                </View>
                <View style={{ alignItems: 'center' }}>
                  <Thumb uri={m.image} size={104} />
                  <View style={{ marginTop: -18 }}>
                    {m.available && kitchen.isOpen
                      ? <Stepper qty={cart.qtyOf(m._id)} onAdd={() => cart.add(kitchen, m)} onRemove={() => cart.remove(m)} />
                      : <View style={[styles.na]}><Text style={{ fontSize: 11, color: colors.muted, fontWeight: '700' }}>{kitchen.isOpen ? 'SOLD OUT' : 'CLOSED'}</Text></View>}
                  </View>
                </View>
              </View>
            ))}
          </View>
        )) : (
          <View style={{ padding: 18 }}>
            {plans.map((p) => {
              const total = p.pricePerMeal * p.mealsPerDay * p.durationDays * (1 - p.discountPct / 100);
              return (
                <Card key={p._id} style={{ marginBottom: 14 }} onPress={() => nav.navigate('Subscribe', { plan: p, kitchen })}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View style={[styles.cadence, p.cadence === 'weekly' && { backgroundColor: colors.infoSoft }]}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: p.cadence === 'weekly' ? colors.info : colors.primary }}>{p.cadence === 'weekly' ? 'WEEKLY' : 'DAILY'} • {p.durationDays} DAYS</Text>
                    </View>
                    {p.discountPct > 0 && <Text style={{ color: colors.veg, fontWeight: '800', fontSize: 12 }}>{p.discountPct}% OFF</Text>}
                  </View>
                  <Text style={[font.h3, { marginTop: 10 }]}>{p.name}</Text>
                  <Text style={[font.small, { marginTop: 3 }]}>{p.description}</Text>
                  <View style={styles.planFoot}>
                    <Text style={font.small}>{p.mealsPerDay} meal{p.mealsPerDay > 1 ? 's' : ''}/day • {rupee(p.pricePerMeal)}/meal</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{rupee(total)}</Text>
                      <Ionicons name="chevron-forward" size={18} color={colors.primary} />
                    </View>
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </ScrollView>

      {cartHere && (
        <Pressable onPress={() => nav.navigate('Cart')} style={[styles.cartBar, { bottom: 14 + insets.bottom }]}>
          <View>
            <Text style={{ color: '#fff', fontWeight: '800' }}>{cart.count} item{cart.count > 1 ? 's' : ''} | {rupee(cart.subtotal)}</Text>
            <Text style={{ color: '#CDEBDB', fontSize: 11 }}>Extra charges may apply</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ color: '#fff', fontWeight: '800', marginRight: 4 }}>View cart</Text>
            <Ionicons name="bag-handle" size={18} color="#fff" />
          </View>
        </Pressable>
      )}
    </View>
  );
}

const Stat = ({ icon, value, label }: { icon: any; value: string; label: string }) => (
  <View style={{ flex: 1, alignItems: 'center' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Ionicons name={icon} size={14} color={colors.primary} />
      <Text style={{ fontWeight: '800', color: colors.text }} numberOfLines={1}>{value}</Text>
    </View>
    <Text style={[font.small, { fontSize: 11, marginTop: 2 }]}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  info: { backgroundColor: '#fff', marginHorizontal: 18, marginTop: -40, borderRadius: radius.lg, padding: 18, ...shadow },
  stats: { flexDirection: 'row', marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border },
  item: { flexDirection: 'row', paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: colors.border },
  na: { backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderColor: colors.border },
  cadence: { backgroundColor: colors.primarySoft, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  planFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  cartBar: { position: 'absolute', left: 16, right: 16, backgroundColor: colors.primary, borderRadius: radius.md, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', ...shadow },
});
