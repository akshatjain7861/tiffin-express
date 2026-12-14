import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { Button, Input } from '../components/ui';
import { colors, font, radius, shadow } from '../theme';

const DEMOS = [
  { role: 'Customer', email: 'customer@tiffin.dev', icon: 'person' as const },
  { role: 'Kitchen', email: 'vendor@tiffin.dev', icon: 'restaurant' as const },
  { role: 'Rider', email: 'rider@tiffin.dev', icon: 'bicycle' as const },
];

export default function LoginScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e = email, p = password) => {
    setErr(''); setBusy(true);
    try { mode === 'login' || e !== email ? await login(e.trim(), p) : await register({ name: name.trim(), email: email.trim(), password }); }
    catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <LinearGradient colors={[colors.primary, colors.primaryDark]} style={styles.hero}>
        <SafeAreaView edges={['top']}>
          <View style={styles.logo}><Ionicons name="leaf" size={28} color={colors.primary} /></View>
          <Text style={styles.brand}>Tiffin Express</Text>
          <Text style={styles.tag}>Home-cooked meals, delivered daily.</Text>
        </SafeAreaView>
      </LinearGradient>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
          <View style={styles.sheet}>
            <View style={styles.tabs}>
              {(['login', 'register'] as const).map((m) => (
                <Pressable key={m} onPress={() => { setMode(m); setErr(''); }} style={[styles.tab, mode === m && styles.tabOn]}>
                  <Text style={[styles.tabText, mode === m && { color: colors.primary }]}>{m === 'login' ? 'Log in' : 'Sign up'}</Text>
                </Pressable>
              ))}
            </View>
            {mode === 'register' && <Input label="Full name" icon="person-outline" value={name} onChangeText={setName} placeholder="Your name" />}
            <Input label="Email" icon="mail-outline" value={email} onChangeText={setEmail} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address" />
            <Input label="Password" icon="lock-closed-outline" value={password} onChangeText={setPassword} placeholder="At least 6 characters" secureTextEntry />
            {!!err && <Text style={styles.err}>{err}</Text>}
            <Button title={mode === 'login' ? 'Log in' : 'Create account'} loading={busy} onPress={() => submit()} />
          </View>

          <Text style={[font.small, { textAlign: 'center', marginTop: 22, marginBottom: 10 }]}>Try a demo account (password demo1234)</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {DEMOS.map((d) => (
              <Pressable key={d.role} style={styles.demo} onPress={() => { setEmail(d.email); setPassword('demo1234'); setMode('login'); submit(d.email, 'demo1234'); }}>
                <Ionicons name={d.icon} size={22} color={colors.primary} />
                <Text style={{ fontWeight: '700', marginTop: 6, color: colors.text }}>{d.role}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 24, paddingBottom: 30, paddingTop: 12, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  logo: { width: 52, height: 52, borderRadius: 16, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginTop: 18 },
  brand: { color: '#fff', fontSize: 30, fontWeight: '900', marginTop: 14, letterSpacing: -0.5 },
  tag: { color: '#D8F0E3', fontSize: 15, marginTop: 4 },
  sheet: { backgroundColor: '#fff', borderRadius: radius.xl, padding: 20, ...shadow },
  tabs: { flexDirection: 'row', backgroundColor: colors.bg, borderRadius: 12, padding: 4, marginBottom: 18 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  tabOn: { backgroundColor: '#fff', ...shadow, shadowOpacity: 0.05 },
  tabText: { fontWeight: '700', color: colors.muted },
  err: { color: colors.danger, marginBottom: 12, fontSize: 13 },
  demo: { flex: 1, backgroundColor: '#fff', borderRadius: radius.md, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
});
