import React, { useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFetch } from '../../lib/useFetch';
import { api } from '../../lib/api';
import { Plan, Subscription } from '../../lib/types';
import { Button, Card, Chip, Empty, Input, Loader } from '../../components/ui';
import { colors, font, rupee } from '../../theme';

const blank = { name: '', description: '', cadence: 'weekly' as 'daily' | 'weekly', durationDays: '7', mealsPerDay: '1', pricePerMeal: '', discountPct: '0' };

export default function VendorPlansScreen() {
  const plans = useFetch<{ plans: Plan[] }>('/vendor/plans');
  const subs = useFetch<{ subscriptions: Subscription[] }>('/subscriptions/kitchen', { refetchOnFocus: true });
  const [form, setForm] = useState(blank);
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState('');

  const save = async () => {
    setErr('');
    try {
      const body = { ...form, description: form.description || undefined, durationDays: +form.durationDays, mealsPerDay: +form.mealsPerDay, pricePerMeal: +form.pricePerMeal, discountPct: +form.discountPct };
      const { plan } = await api('/vendor/plans', { body });
      plans.setData((d) => d && { plans: [...d.plans, plan] }); setForm(blank); setAdding(false);
    } catch (e: any) { setErr(e.message); }
  };
  const toggle = async (p: Plan) => {
    const { plan } = await api(`/vendor/plans/${p._id}`, { method: 'PATCH', body: { active: !p.active } });
    plans.setData((d) => d && { plans: d.plans.map((x) => (x._id === plan._id ? plan : x)) });
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={font.h1}>Plans</Text>
          <Button small title={adding ? 'Close' : 'New plan'} icon={adding ? 'close' : 'add'} variant={adding ? 'outline' : 'primary'} onPress={() => setAdding(!adding)} />
        </View>
        {adding && (
          <Card style={{ marginTop: 14 }}>
            <Input label="Plan name" value={form.name} onChangeText={(name) => setForm({ ...form, name })} placeholder="Weekly Lunch Box" />
            <Input label="Description" value={form.description} onChangeText={(description) => setForm({ ...form, description })} />
            <View style={{ flexDirection: 'row', marginBottom: 14 }}>
              <Chip label="Weekly (7 days)" active={form.cadence === 'weekly'} onPress={() => setForm({ ...form, cadence: 'weekly', durationDays: '7' })} />
              <Chip label="Daily (monthly)" active={form.cadence === 'daily'} onPress={() => setForm({ ...form, cadence: 'daily', durationDays: '30' })} />
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {([['Days', 'durationDays'], ['Meals/day', 'mealsPerDay'], ['₹/meal', 'pricePerMeal'], ['% off', 'discountPct']] as const).map(([l, k]) => (
                <View key={k} style={{ flex: 1 }}><Input label={l} keyboardType="numeric" value={(form as any)[k]} onChangeText={(v) => setForm({ ...form, [k]: v.replace(/[^0-9.]/g, '') })} /></View>
              ))}
            </View>
            {!!err && <Text style={{ color: colors.danger, marginBottom: 10 }}>{err}</Text>}
            <Button title="Create plan" onPress={save} />
          </Card>
        )}
        {plans.loading ? <Loader /> : (plans.data?.plans || []).map((p) => (
          <Card key={p._id} style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', opacity: p.active ? 1 : 0.6 }}>
            <View style={{ flex: 1 }}>
              <Text style={font.h3}>{p.name}</Text>
              <Text style={[font.small, { marginTop: 3 }]}>{p.cadence} • {p.durationDays} days • {p.mealsPerDay}/day • {rupee(p.pricePerMeal)}/meal • {p.discountPct}% off</Text>
            </View>
            <Switch value={p.active} onValueChange={() => toggle(p)} trackColor={{ true: colors.primary }} />
          </Card>
        ))}

        <Text style={[font.h2, { marginTop: 26, marginBottom: 4 }]}>Subscribers</Text>
        {subs.loading ? <Loader /> : !subs.data?.subscriptions.length ? <Empty icon="people-outline" title="No subscribers yet" text="Customers who subscribe to a plan show up here." /> :
          subs.data.subscriptions.map((s) => (
            <Card key={s._id} style={{ marginTop: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={font.h3}>{s.customer?.name}</Text><Text style={{ fontWeight: '800', color: colors.text }}>{rupee(s.total)}</Text>
              </View>
              <Text style={[font.small, { marginTop: 3 }]}>{s.planSnapshot.name} • {s.mealSlot} • {s.status}</Text>
              <Text style={[font.small, { marginTop: 2 }]}>{new Date(s.startDate).toDateString()} → {new Date(s.endDate).toDateString()}</Text>
            </Card>
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}
