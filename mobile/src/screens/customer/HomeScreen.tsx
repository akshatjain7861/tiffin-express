import React, { useMemo, useState } from 'react';
import { FlatList, Image, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../lib/useFetch';
import { Kitchen } from '../../lib/types';
import { Card, Chip, Empty, ErrorBox, Input, Loader } from '../../components/ui';
import { colors, font, radius, rupee } from '../../theme';

export default function HomeScreen() {
  const nav = useNavigation<any>();
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const { data, loading, error, reload, refresh, refreshing } = useFetch<{ kitchens: Kitchen[] }>('/kitchens');

  const list = useMemo(() => (data?.kitchens || []).filter((k) =>
    (!vegOnly || k.veg) && (!q.trim() || `${k.name} ${k.cuisine.join(' ')} ${k.tagline}`.toLowerCase().includes(q.trim().toLowerCase()))), [data, q, vegOnly]);

  const header = (
    <View>
      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <Text style={font.small}>Delivering to</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="location" size={16} color={colors.primary} />
            <Text numberOfLines={1} style={[font.h3, { marginLeft: 4, flexShrink: 1 }]}>{user?.address?.line?.split(',').slice(0, 2).join(',') || 'Set your address at checkout'}</Text>
          </View>
        </View>
        <View style={styles.avatar}><Text style={{ color: '#fff', fontWeight: '800' }}>{user?.name?.[0]}</Text></View>
      </View>
      <Text style={[font.h1, { marginTop: 14 }]}>Hi {user?.name?.split(' ')[0]}, what's for lunch?</Text>
      <View style={{ marginTop: 14 }}>
        <Input icon="search" placeholder="Search kitchens, thali, biryani…" value={q} onChangeText={setQ} />
      </View>
      <LinearGradient colors={['#FFF3C9', '#FFE08A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.banner}>
        <View style={{ flex: 1 }}>
          <Text style={styles.bannerKicker}>MONTHLY PLANS</Text>
          <Text style={styles.bannerTitle}>Save up to 15% with a tiffin subscription</Text>
          <Text style={{ color: '#6B5200', marginTop: 4, fontSize: 12 }}>Daily lunch or dinner, pause anytime</Text>
        </View>
        <Text style={{ fontSize: 54 }}>🍱</Text>
      </LinearGradient>
      <View style={{ flexDirection: 'row', marginBottom: 14 }}>
        <Chip label="All" active={!vegOnly} onPress={() => setVegOnly(false)} />
        <Chip label="Pure veg" icon="leaf" active={vegOnly} onPress={() => setVegOnly(true)} />
      </View>
      <Text style={[font.h2, { marginBottom: 12 }]}>{list.length} kitchens near you</Text>
    </View>
  );

  if (loading) return <Loader label="Finding kitchens near you…" />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={list}
        keyExtractor={(k) => k._id}
        contentContainerStyle={{ padding: 18, paddingBottom: 40 }}
        ListHeaderComponent={header}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
        ListEmptyComponent={<Empty icon="search" title="No kitchens match" text="Try another search or turn off the veg filter." />}
        renderItem={({ item: k }) => (
          <Card style={styles.kCard} onPress={() => nav.navigate('Kitchen', { id: k._id, name: k.name })}>
            <Image source={{ uri: k.image }} style={styles.kImg} />
            {!k.isOpen && <View style={styles.closed}><Text style={{ color: '#fff', fontWeight: '800' }}>Closed now</Text></View>}
            <View style={styles.eta}><Ionicons name="time-outline" size={12} color={colors.text} /><Text style={styles.etaText}>{k.deliveryMins} min</Text></View>
            <View style={{ padding: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={font.h3}>{k.name}</Text>
                <View style={styles.rating}><Ionicons name="star" size={11} color="#fff" /><Text style={styles.ratingText}>{k.rating.toFixed(1)}</Text></View>
              </View>
              <Text style={[font.small, { marginTop: 3 }]} numberOfLines={1}>{k.cuisine.join(' • ')}</Text>
              <View style={styles.kFoot}>
                <Text style={{ color: colors.muted, fontSize: 12, flex: 1 }} numberOfLines={1}>{k.tagline}</Text>
                {k.startingPrice != null && <Text style={{ fontWeight: '700', color: colors.text, fontSize: 12 }}>from {rupee(k.startingPrice)}</Text>}
              </View>
              {k.veg && <View style={styles.vegTag}><Ionicons name="leaf" size={11} color={colors.veg} /><Text style={{ color: colors.veg, fontSize: 11, fontWeight: '700', marginLeft: 3 }}>PURE VEG</Text></View>}
            </View>
          </Card>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  banner: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, padding: 18, marginBottom: 16 },
  bannerKicker: { fontSize: 11, fontWeight: '800', color: '#8A6A00', letterSpacing: 1 },
  bannerTitle: { fontSize: 17, fontWeight: '800', color: '#3D2E00', marginTop: 4 },
  kCard: { padding: 0, marginBottom: 18, overflow: 'hidden' },
  kImg: { width: '100%', height: 170, backgroundColor: colors.primarySoft },
  closed: { ...StyleSheet.absoluteFill as object, height: 170, backgroundColor: 'rgba(0,0,0,.45)', alignItems: 'center', justifyContent: 'center' },
  eta: { position: 'absolute', top: 138, left: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, gap: 3 },
  etaText: { fontSize: 12, fontWeight: '700', color: colors.text },
  rating: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.veg, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, gap: 2 },
  ratingText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  kFoot: { flexDirection: 'row', alignItems: 'center', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border, borderStyle: 'dashed' },
  vegTag: { position: 'absolute', top: -150, right: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
});
