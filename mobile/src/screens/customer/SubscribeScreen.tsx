import React, { useMemo, useState } from 'react';
import { Alert, Platform, ScrollView, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { Kitchen, Plan } from '../../lib/types';
import AddressPicker from '../../components/AddressPicker';
import { Button, Card, Chip } from '../../components/ui';
import { colors, font, rupee } from '../../theme';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function SubscribeScreen() {
  const { params } = useRoute<any>();
  const plan: Plan = params.plan; const kitchen: Kitchen = params.kitchen;
  const nav = useNavigation<any>();
  const { user } = useAuth();
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i + 1); return d; }), []);
  const [start, setStart] = useState(iso(days[0]));
  const [slot, setSlot] = useState<'lunch' | 'dinner'>('lunch');
  const [busy, setBusy] = useState(false);
  const gross = plan.pricePerMeal * plan.mealsPerDay * plan.durationDays;
  const total = Math.round(gross * (1 - plan.discountPct / 100) * 100) / 100;

  const subscribe = async () => {
    if (!user?.address) return Platform.OS === 'web' ? window.alert('Add a delivery address first') : Alert.alert('Add a delivery address first');
    setBusy(true);
    try {
      await api('/subscriptions', { body: { planId: plan._id, startDate: start, mealSlot: slot, paymentMethod: 'cod', address: { line: user.address.line, lat: user.address.lat, lng: user.address.lng } } });
      nav.reset({ index: 0, routes: [{ name: 'Tabs', params: { screen: 'Orders', params: { seg: 'subs' } } }] });
    } catch (e: any) { Platform.OS === 'web' ? window.alert(e.message) : Alert.alert('Could not subscribe', e.message); } finally { setBusy(false); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 120 }}>
        <Card style={{ backgroundColor: colors.primary }}>
          <Text style={{ color: '#CDEBDB', fontWeight: '800', fontSize: 11, letterSpacing: 1 }}>{kitchen.name.toUpperCase()}</Text>
          <Text style={{ color: '#fff', fontSize: 22, fontWeight: '900', marginTop: 6 }}>{plan.name}</Text>
          <Text style={{ color: '#E3F4EA', marginTop: 4 }}>{plan.description}</Text>
          <View style={{ flexDirection: 'row', marginTop: 16, gap: 18 }}>
            {[['calendar', `${plan.durationDays} days`], ['restaurant', `${plan.mealsPerDay}/day`], ['pricetag', `${plan.discountPct}% off`]].map(([i, t]) => (
              <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Ionicons name={i as any} size={15} color={colors.accent} /><Text style={{ color: '#fff', fontWeight: '700' }}>{t}</Text></View>
            ))}
          </View>
        </Card>

        <Text style={[font.h2, { marginTop: 22, marginBottom: 10 }]}>Start date</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {days.map((d) => {
            const on = iso(d) === start;
            return (
              <Card key={iso(d)} onPress={() => setStart(iso(d))} style={{ width: 64, alignItems: 'center', marginRight: 10, paddingVertical: 12, paddingHorizontal: 0, backgroundColor: on ? colors.primary : '#fff' }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: on ? '#CDEBDB' : colors.muted }}>{d.toLocaleDateString('en-IN', { weekday: 'short' }).toUpperCase()}</Text>
                <Text style={{ fontSize: 20, fontWeight: '900', color: on ? '#fff' : colors.text, marginTop: 2 }}>{d.getDate()}</Text>
              </Card>
            );
          })}
        </ScrollView>

        <Text style={[font.h2, { marginTop: 22, marginBottom: 10 }]}>Meal slot</Text>
        <View style={{ flexDirection: 'row' }}>
          <Chip label="Lunch  12–2 pm" icon="sunny-outline" active={slot === 'lunch'} onPress={() => setSlot('lunch')} />
          <Chip label="Dinner  7–9 pm" icon="moon-outline" active={slot === 'dinner'} onPress={() => setSlot('dinner')} />
        </View>

        <Text style={[font.h2, { marginTop: 22, marginBottom: 10 }]}>Deliver to</Text>
        <AddressPicker />

        <Card style={{ marginTop: 18 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={font.small}>{plan.durationDays} days × {plan.mealsPerDay} × {rupee(plan.pricePerMeal)}</Text><Text style={{ color: colors.muted, textDecorationLine: 'line-through' }}>{rupee(gross)}</Text></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}><Text style={font.h3}>Plan total (COD)</Text><Text style={font.h3}>{rupee(total)}</Text></View>
        </Card>
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 24, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.border }}>
        <Button title={`Subscribe for ${rupee(total)}`} icon="calendar" loading={busy} onPress={subscribe} />
      </View>
    </View>
  );
}
