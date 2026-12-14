import React from 'react';
import { View, Text } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { CartProvider, useCart } from './src/context/CartContext';
import { Loader } from './src/components/ui';
import { colors } from './src/theme';
import LoginScreen from './src/screens/LoginScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import HomeScreen from './src/screens/customer/HomeScreen';
import KitchenScreen from './src/screens/customer/KitchenScreen';
import CartScreen from './src/screens/customer/CartScreen';
import SubscribeScreen from './src/screens/customer/SubscribeScreen';
import OrdersScreen from './src/screens/customer/OrdersScreen';
import TrackScreen from './src/screens/customer/TrackScreen';
import VendorOrdersScreen from './src/screens/vendor/VendorOrdersScreen';
import VendorMenuScreen from './src/screens/vendor/VendorMenuScreen';
import VendorPlansScreen from './src/screens/vendor/VendorPlansScreen';
import DeliveriesScreen from './src/screens/delivery/DeliveriesScreen';
import DeliveryDetailScreen from './src/screens/delivery/DeliveryDetailScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const navTheme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.bg, primary: colors.primary } };
const tabOptions = (icons: Record<string, [any, any]>) => ({ route }: any) => ({
  headerShown: false,
  tabBarActiveTintColor: colors.primary,
  tabBarInactiveTintColor: '#8C958F',
  tabBarStyle: { height: 64, paddingTop: 6, paddingBottom: 8, borderTopColor: colors.border },
  tabBarLabelStyle: { fontSize: 11, fontWeight: '700' as const },
  tabBarIcon: ({ focused, color }: any) => <Ionicons name={icons[route.name][focused ? 0 : 1]} size={23} color={color} />,
});
const stackOpts = { headerTintColor: colors.text, headerShadowVisible: false, headerStyle: { backgroundColor: colors.bg }, headerTitleStyle: { fontWeight: '800' as const } };

function CartBadgeIcon({ color, focused }: any) {
  const { count } = useCart();
  return (
    <View>
      <Ionicons name={focused ? 'bag-handle' : 'bag-handle-outline'} size={23} color={color} />
      {count > 0 && <View style={{ position: 'absolute', right: -8, top: -4, backgroundColor: colors.accent, borderRadius: 9, minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 10, fontWeight: '900' }}>{count}</Text></View>}
    </View>
  );
}

function CustomerTabs() {
  return (
    <Tab.Navigator screenOptions={tabOptions({ Home: ['home', 'home-outline'], Orders: ['receipt', 'receipt-outline'], CartTab: ['bag-handle', 'bag-handle-outline'], Profile: ['person', 'person-outline'] })}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="CartTab" component={CartScreen} options={{ title: 'Cart', headerShown: true, ...stackOpts, tabBarIcon: (p) => <CartBadgeIcon {...p} /> }} />
      <Tab.Screen name="Orders" component={OrdersScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
function VendorTabs() {
  return (
    <Tab.Navigator screenOptions={tabOptions({ Orders: ['flame', 'flame-outline'], Menu: ['restaurant', 'restaurant-outline'], Plans: ['calendar', 'calendar-outline'], Profile: ['person', 'person-outline'] })}>
      <Tab.Screen name="Orders" component={VendorOrdersScreen} />
      <Tab.Screen name="Menu" component={VendorMenuScreen} />
      <Tab.Screen name="Plans" component={VendorPlansScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
function RiderTabs() {
  return (
    <Tab.Navigator screenOptions={tabOptions({ Deliveries: ['bicycle', 'bicycle-outline'], Profile: ['person', 'person-outline'] })}>
      <Tab.Screen name="Deliveries" component={DeliveriesScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function Root() {
  const { user, booting } = useAuth();
  if (booting) return <Loader label="Warming up the tawa…" />;
  return (
    <Stack.Navigator screenOptions={stackOpts}>
      {!user ? (
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      ) : user.role === 'customer' ? (
        <>
          <Stack.Screen name="Tabs" component={CustomerTabs} options={{ headerShown: false }} />
          <Stack.Screen name="Kitchen" component={KitchenScreen} options={({ route }: any) => ({ title: route.params?.name || 'Kitchen' })} />
          <Stack.Screen name="Cart" component={CartScreen} options={{ title: 'Checkout' }} />
          <Stack.Screen name="Subscribe" component={SubscribeScreen} options={{ title: 'Subscribe' }} />
          <Stack.Screen name="Track" component={TrackScreen} options={{ title: 'Track order' }} />
        </>
      ) : user.role === 'vendor' ? (
        <Stack.Screen name="VendorTabs" component={VendorTabs} options={{ headerShown: false }} />
      ) : (
        <>
          <Stack.Screen name="RiderTabs" component={RiderTabs} options={{ headerShown: false }} />
          <Stack.Screen name="DeliveryDetail" component={DeliveryDetailScreen} options={{ title: 'Delivery' }} />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <CartProvider>
          <NavigationContainer theme={navTheme}>
            <StatusBar style="dark" />
            <Root />
          </NavigationContainer>
        </CartProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
