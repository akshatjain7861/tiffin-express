export type Role = 'customer' | 'vendor' | 'delivery';
export type LatLng = { lat: number; lng: number };
export type Address = LatLng & { line: string; label?: string };
export type User = { _id: string; name: string; email: string; phone?: string; role: Role; address?: Address; isOnline?: boolean };
export type Kitchen = {
  _id: string; name: string; tagline?: string; cuisine: string[]; veg: boolean; image?: string;
  rating: number; ratingCount: number; deliveryMins: number; address: Address; isOpen: boolean; startingPrice?: number | null;
};
export type MenuItem = { _id: string; kitchen: string; name: string; description?: string; price: number; veg: boolean; category: string; image?: string; available: boolean };
export type Plan = { _id: string; kitchen: string; name: string; description?: string; cadence: 'daily' | 'weekly'; durationDays: number; mealsPerDay: number; pricePerMeal: number; discountPct: number; active: boolean };
export type OrderStatus = 'placed' | 'accepted' | 'preparing' | 'ready' | 'picked_up' | 'delivered' | 'rejected' | 'cancelled';
export type Order = {
  _id: string; code: string; status: OrderStatus; createdAt: string;
  customer: { _id: string; name: string; phone?: string };
  kitchen: { _id: string; name: string; image?: string; address: Address };
  deliveryPartner?: { _id: string; name: string; phone?: string; lastLocation?: LatLng } | null;
  items: { name: string; price: number; qty: number; veg: boolean }[];
  pricing: { subtotal: number; deliveryFee: number; taxes: number; total: number };
  paymentMethod: 'cod' | 'online'; paymentStatus: 'pending' | 'paid';
  address: Address; note?: string; driverLocation?: LatLng & { at?: string };
  timeline: { status: string; at: string }[];
};
export type Subscription = {
  _id: string; kitchen: { _id: string; name: string; image?: string }; customer?: { name: string; phone?: string };
  planSnapshot: Omit<Plan, '_id' | 'kitchen' | 'active'>; startDate: string; endDate: string; mealSlot: 'lunch' | 'dinner';
  total: number; status: 'active' | 'paused' | 'cancelled' | 'completed'; paymentMethod: string;
};
