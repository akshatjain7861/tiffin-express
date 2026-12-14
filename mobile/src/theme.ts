export const colors = {
  primary: '#1B8A5A',
  primaryDark: '#126B45',
  primarySoft: '#E6F4EC',
  accent: '#F4B400',
  accentSoft: '#FFF6DB',
  bg: '#F6F7F4',
  card: '#FFFFFF',
  text: '#17211B',
  muted: '#6B7570',
  border: '#E5E8E3',
  danger: '#D64545',
  dangerSoft: '#FDECEC',
  veg: '#1F9D55',
  nonveg: '#C0392B',
  info: '#2F6FDE',
  infoSoft: '#E8F0FD',
};

export const radius = { sm: 8, md: 14, lg: 20, xl: 28 };
export const space = (n: number) => n * 4;

export const shadow = {
  shadowColor: '#0B2416',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
};

export const font = {
  h1: { fontSize: 26, fontWeight: '800' as const, color: colors.text, letterSpacing: -0.4 },
  h2: { fontSize: 20, fontWeight: '800' as const, color: colors.text, letterSpacing: -0.2 },
  h3: { fontSize: 16, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 14, color: colors.text },
  small: { fontSize: 12, color: colors.muted },
};

export const rupee = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export const STATUS_META: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  placed: { label: 'Placed', color: colors.info, bg: colors.infoSoft, icon: 'receipt-outline' },
  accepted: { label: 'Accepted', color: colors.primary, bg: colors.primarySoft, icon: 'checkmark-circle-outline' },
  preparing: { label: 'Cooking', color: '#B7791F', bg: colors.accentSoft, icon: 'flame-outline' },
  ready: { label: 'Ready', color: '#7E3AF2', bg: '#F1EAFE', icon: 'bag-check-outline' },
  picked_up: { label: 'On the way', color: colors.info, bg: colors.infoSoft, icon: 'bicycle-outline' },
  delivered: { label: 'Delivered', color: colors.veg, bg: colors.primarySoft, icon: 'home-outline' },
  rejected: { label: 'Rejected', color: colors.danger, bg: colors.dangerSoft, icon: 'close-circle-outline' },
  cancelled: { label: 'Cancelled', color: colors.muted, bg: '#EEF0ED', icon: 'ban-outline' },
};
export const FLOW = ['placed', 'accepted', 'preparing', 'ready', 'picked_up', 'delivered'];
