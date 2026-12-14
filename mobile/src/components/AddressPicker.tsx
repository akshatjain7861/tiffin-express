import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { reverseGeocode, searchPlaces } from '../lib/geo';
import { Address } from '../lib/types';
import { Card, Input } from './ui';
import { colors, font } from '../theme';

// Address search uses Nominatim through our server (debounced, min 3 chars, cached).
export default function AddressPicker() {
  const { user, setUser } = useAuth();
  const [editing, setEditing] = useState(!user?.address);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Address[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const timer = useRef<any>(null);

  useEffect(() => {
    clearTimeout(timer.current);
    if (q.trim().length < 3) { setResults([]); return; }
    timer.current = setTimeout(async () => {
      setBusy(true);
      try { setResults((await searchPlaces(q)).results); setErr(''); } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
    }, 700);
    return () => clearTimeout(timer.current);
  }, [q]);

  const save = async (a: Address) => {
    const { user: u } = await api('/auth/me', { method: 'PATCH', body: { address: { label: 'Home', line: a.line.slice(0, 200), lat: a.lat, lng: a.lng } } });
    setUser(u); setEditing(false); setQ(''); setResults([]);
  };

  const useGps = async () => {
    setBusy(true); setErr('');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') throw new Error('Location permission denied');
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      await save(await reverseGeocode({ lat: pos.coords.latitude, lng: pos.coords.longitude }));
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="home" size={17} color={colors.primary} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={font.h3}>Deliver to {user?.address?.label || ''}</Text>
          <Text style={[font.small, { marginTop: 3, lineHeight: 17 }]} numberOfLines={2}>{user?.address?.line || 'No address yet'}</Text>
        </View>
        {!editing && <Pressable onPress={() => setEditing(true)}><Text style={{ color: colors.primary, fontWeight: '800' }}>CHANGE</Text></Pressable>}
      </View>
      {editing && (
        <View style={{ marginTop: 14 }}>
          <Pressable onPress={useGps} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <Ionicons name="navigate" size={16} color={colors.primary} />
            <Text style={{ color: colors.primary, fontWeight: '700', marginLeft: 6 }}>Use my current location</Text>
          </Pressable>
          <Input icon="search" placeholder="Search area, street, landmark" value={q} onChangeText={setQ} />
          {busy && <ActivityIndicator color={colors.primary} />}
          {!!err && <Text style={{ color: colors.danger, fontSize: 12 }}>{err}</Text>}
          {results.map((r) => (
            <Pressable key={`${r.lat},${r.lng}`} onPress={() => save(r)} style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: 'row' }}>
              <Ionicons name="location-outline" size={16} color={colors.muted} style={{ marginTop: 2 }} />
              <Text style={[font.body, { marginLeft: 8, flex: 1, fontSize: 13 }]} numberOfLines={2}>{r.line}</Text>
            </Pressable>
          ))}
          <Text style={[font.small, { fontSize: 10, marginTop: 6 }]}>Search by OpenStreetMap Nominatim</Text>
        </View>
      )}
    </Card>
  );
}
