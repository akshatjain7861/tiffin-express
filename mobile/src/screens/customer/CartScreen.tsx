import React, { useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useCart, DELIVERY_FEE, FREE_ABOVE, TAX } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import AddressPicker from '../../components/AddressPicker';
import { Button, Card, Empty, Stepper, VegDot } from '../../components/ui';
import { colors, font, rupee } from '../../theme';

const notify = (t: string, m: string) => (Platform.OS === 'web' ? window.alert(`${t}\n${m}`) : Alert.alert(t, m));

export default function CartScreen() {
  const nav = useNavigation<any>();
  const cart = useCart();
  const { user } = useAuth();
  const [note, setNote] = useState('');
  const [placing, setPlacing] = useState(false);

  if (!cart.count) return <Empty icon="bag-handle-outline" title="Your cart is empty" text="Add a thali or two from a kitchen nearby." action={<Button small title="Browse kitchens" onPress={() => nav.navigate('Tabs', { screen: 'Home' })} />} />;

  const fee = cart.subtotal >= FREE_ABOVE ? 0 : DELIVERY_FEE;
  const taxes = Math.round(cart.subtotal * TAX * 100) / 100;
  const total = cart.subtotal + fee + taxes;

  const place = async () => {
    if (!user?.address) return notify('Add an address', 'Please set a delivery address first.');
    setPlacing(true);
    try {
      const { order } = await api('/orders', { body: {
        kitchenId: cart.kitchen!._id, paymentMethod: 'cod', note: note || undefined,
        items: cart.lines.map((l) => ({ menuItemId: l.item._id, qty: l.qty })),
        address: { line: user.address.line, lat: user.address.lat, lng: user.address.lng },
      } });
      cart.clear();
      nav.reset({ index: 1, routes: [{ name: 'Tabs', params: { screen: 'Orders' } }, { name: 'Track', params: { id: order._id } }] });
    } catch (e: any) { notify('Could not place order', e.message); } finally { setPlacing(false); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 130 }}>
        <Card>
          <Text style={font.h3}>{cart.kitchen?.name}</Text>
          <Text style={font.small}>{cart.kitchen?.address.line}</Text>
          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 12 }} />
          {cart.lines.map(({ item, qty }) => (
            <View key={item._id} style={styles.line}>
              <VegDot veg={item.veg} />
              <View style={{ flex: 1, marginHorizontal: 10 }}>
                <Text style={{ fontWeight: '600', color: colors.text }}>{item.name}</Text>
                <Text style={font.small}>{rupee(item.price)}</Text>
              </View>
              <Stepper qty={qty} onAdd={() => cart.add(cart.kitchen!, item)} onRemove={() => cart.remove(item)} />
              <Text style={{ width: 60, textAlign: 'right', fontWeight: '700', color: colors.text }}>{rupee(item.price * qty)}</Text>
            </View>
          ))}
          <View style={styles.note}>
            <Ionicons name="create-outline" size={16} color={colors.muted} />
            <TextInput value={note} onChangeText={setNote} maxLength={200} placeholder="Cooking note (e.g. less spicy)" placeholderTextColor="#9AA39E" style={{ flex: 1, marginLeft: 8, color: colors.text }} />
          </View>
        </Card>

        <Text style={[font.h2, { marginTop: 20, marginBottom: 10 }]}>Delivery address</Text>
        <AddressPicker />

        <Text style={[font.h2, { marginTop: 20, marginBottom: 10 }]}>Bill details</Text>
        <Card>
          <Row label="Item total" value={rupee(cart.subtotal)} />
          <Row label={fee ? `Delivery fee (free above ${rupee(FREE_ABOVE)})` : 'Delivery fee'} value={fee ? rupee(fee) : 'FREE'} green={!fee} />
          <Row label="GST (5%)" value={`₹${taxes.toFixed(2)}`} />
          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 10 }} />
          <Row label="To pay" value={`₹${total.toFixed(2)}`} bold />
          <Text style={[font.small, { fontSize: 11, marginTop: 6 }]}>Final amount is calculated by the server when you place the order.</Text>
        </Card>

        <Card style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="cash-outline" size={22} color={colors.primary} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={font.h3}>Cash on delivery</Text>
            <Text style={font.small}>Pay the rider in cash or UPI at your door</Text>
          </View>
          <Ionicons name="radio-button-on" size={20} color={colors.primary} />
        </Card>
      </ScrollView>
      <View style={styles.footer}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 17, color: colors.text }}>₹{total.toFixed(2)}</Text>
          <Text style={font.small}>Cash on delivery</Text>
        </View>
        <Button title="Place order" icon="checkmark-circle" loading={placing} onPress={place} style={{ flex: 1.3 }} />
      </View>
    </View>
  );
}

const Row = ({ label, value, bold, green }: { label: string; value: string; bold?: boolean; green?: boolean }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
    <Text style={{ color: bold ? colors.text : colors.muted, fontWeight: bold ? '800' : '400', fontSize: bold ? 15 : 13 }}>{label}</Text>
    <Text style={{ color: green ? colors.veg : colors.text, fontWeight: bold ? '800' : '600', fontSize: bold ? 15 : 13 }}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  note: { flexDirection: 'row', alignItems: 'center', marginTop: 10, backgroundColor: colors.bg, borderRadius: 10, paddingHorizontal: 12, height: 42 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', padding: 16, paddingBottom: 24, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: colors.border },
});
