import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../lib/api';
import { Button, Card } from '../components/ui';
import { colors, font } from '../theme';

const ROLE_LABEL = { customer: 'Customer', vendor: 'Kitchen partner', delivery: 'Delivery partner' };

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  if (!user) return null;
  const rows: [any, string, string | undefined][] = [
    ['mail-outline', 'Email', user.email], ['call-outline', 'Phone', user.phone], ['home-outline', 'Address', user.address?.line], ['server-outline', 'API', API_URL],
  ];
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 18 }}>
        <View style={{ alignItems: 'center', marginVertical: 18 }}>
          <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontSize: 34, fontWeight: '900' }}>{user.name[0]}</Text>
          </View>
          <Text style={[font.h2, { marginTop: 12 }]}>{user.name}</Text>
          <View style={{ backgroundColor: colors.primarySoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, marginTop: 6 }}>
            <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 12 }}>{ROLE_LABEL[user.role]}</Text>
          </View>
        </View>
        <Card>
          {rows.filter((r) => r[2]).map(([icon, label, value], i) => (
            <View key={label} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
              <Ionicons name={icon} size={18} color={colors.muted} />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={font.small}>{label}</Text>
                <Text style={{ color: colors.text, marginTop: 2 }} numberOfLines={2}>{value}</Text>
              </View>
            </View>
          ))}
        </Card>
        <Button title="Log out" variant="outline" icon="log-out-outline" onPress={logout} style={{ marginTop: 20 }} />
        <Text style={[font.small, { textAlign: 'center', marginTop: 20, fontSize: 11 }]}>Map data © OpenStreetMap contributors • Routing by OSRM</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
