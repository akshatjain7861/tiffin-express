import React, { useState } from 'react';
import { FlatList, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFetch } from '../../lib/useFetch';
import { api } from '../../lib/api';
import { MenuItem } from '../../lib/types';
import { Button, Card, Chip, Empty, ErrorBox, Input, Loader, Thumb, VegDot } from '../../components/ui';
import { colors, font, rupee } from '../../theme';

export default function VendorMenuScreen() {
  const { data, setData, loading, error, reload } = useFetch<{ menu: MenuItem[] }>('/vendor/menu');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', price: '', category: 'Thali', description: '', veg: true });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  const toggle = async (m: MenuItem) => {
    const { item } = await api(`/vendor/menu/${m._id}`, { method: 'PATCH', body: { available: !m.available } });
    setData((d) => d && { menu: d.menu.map((x) => (x._id === item._id ? item : x)) });
  };
  const save = async () => {
    setErr(''); setSaving(true);
    try {
      const { item } = await api('/vendor/menu', { body: { ...form, price: Number(form.price), description: form.description || undefined } });
      setData((d) => d && { menu: [...d.menu, item] });
      setForm({ name: '', price: '', category: 'Thali', description: '', veg: true }); setAdding(false);
    } catch (e: any) { setErr(e.message); } finally { setSaving(false); }
  };

  if (loading) return <Loader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={data?.menu || []}
        keyExtractor={(m) => m._id}
        contentContainerStyle={{ padding: 18, paddingBottom: 40, flexGrow: 1 }}
        ListHeaderComponent={
          <View style={{ marginBottom: 14 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={font.h1}>Menu</Text>
              <Button small title={adding ? 'Close' : 'Add item'} icon={adding ? 'close' : 'add'} variant={adding ? 'outline' : 'primary'} onPress={() => setAdding(!adding)} />
            </View>
            {adding && (
              <Card style={{ marginTop: 14 }}>
                <Input label="Dish name" value={form.name} onChangeText={(name) => setForm({ ...form, name })} placeholder="e.g. Kadhi Chawal" />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}><Input label="Price (₹)" keyboardType="numeric" value={form.price} onChangeText={(price) => setForm({ ...form, price: price.replace(/[^0-9.]/g, '') })} placeholder="99" /></View>
                  <View style={{ flex: 1 }}><Input label="Category" value={form.category} onChangeText={(category) => setForm({ ...form, category })} /></View>
                </View>
                <Input label="Description" value={form.description} onChangeText={(description) => setForm({ ...form, description })} placeholder="What's in it?" />
                <View style={{ flexDirection: 'row', marginBottom: 14 }}>
                  <Chip label="Veg" active={form.veg} onPress={() => setForm({ ...form, veg: true })} />
                  <Chip label="Non-veg" active={!form.veg} onPress={() => setForm({ ...form, veg: false })} />
                </View>
                {!!err && <Text style={{ color: colors.danger, marginBottom: 10 }}>{err}</Text>}
                <Button title="Save item" loading={saving} onPress={save} />
              </Card>
            )}
          </View>
        }
        ListEmptyComponent={<Empty icon="fast-food-outline" title="No dishes yet" text="Add your first tiffin item." />}
        renderItem={({ item: m }) => (
          <Card style={{ marginBottom: 12, flexDirection: 'row', alignItems: 'center', opacity: m.available ? 1 : 0.6 }}>
            <Thumb uri={m.image} size={60} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}><VegDot veg={m.veg} /><Text style={[font.h3, { marginLeft: 6, flexShrink: 1 }]} numberOfLines={1}>{m.name}</Text></View>
              <Text style={[font.small, { marginTop: 3 }]}>{m.category} • {rupee(m.price)}</Text>
            </View>
            <View style={{ alignItems: 'center' }}>
              <Switch value={m.available} onValueChange={() => toggle(m)} trackColor={{ true: colors.primary }} />
              <Text style={{ fontSize: 10, color: colors.muted }}>{m.available ? 'In stock' : 'Sold out'}</Text>
            </View>
          </Card>
        )}
      />
    </SafeAreaView>
  );
}
