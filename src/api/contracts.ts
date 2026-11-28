export const categories = [
  "Arte digital",
  "Fotografia",
  "Música",
  "Arte 3D",
  "Colecionáveis",
  "Generativa",
  "Jogos",
  "Assinaturas",
  "Utilidade",
] as const;
export const networks = ["Ethereum", "Polygon", "Solana"] as const;
export type Network = (typeof networks)[number];
export type Edition = { id: string; available: number };
export type Nft = {
  id: string;
  name: string;
  token: string;
  price: string;
  oldPrice?: string;
  image: string;
  images: string[];
  category: string;
  network: Network;
  edition: string;
  editions: Edition[];
  rare?: boolean;
  rating: string;
  reviewCount: number;
  reviews: { author: string; text: string }[];
  version: number;
};
export type CatalogParams = {
  q?: string;
  category?: string;
  network?: string;
  min?: string;
  max?: string;
  sort?: string;
  tab?: string;
  page?: number;
  limit?: number;
  ids?: string;
};
export type Catalog = {
  items: Nft[];
  total: number;
  page: number;
  pages: number;
  facets: {
    categories: Record<string, number>;
    networks: Record<string, number>;
  };
};
export type Profile = {
  displayName: string;
  username: string;
  email: string;
  walletName: string;
  ens: string;
  avatar?: string;
};
export type User = { id: string; profile: Profile };
export type Session = { user: User; expiresAt: string };
export type AuthResult = Session & { token: string };
export type Wallet = {
  id: string;
  name: string;
  nickname: string;
  network: Network;
  address: string;
  type: string;
  email: string;
  profileName: string;
  ens: string;
  referral: string;
  primary: boolean;
};
export type WalletInput = Omit<Wallet, "id">;
export type CartItem = {
  key: string;
  id: string;
  edition: string;
  quantity: number;
  nft: Nft;
  unitPrice: string;
  lineTotal: string;
  available: number;
};
export type Quote = {
  id: string;
  fingerprint: string;
  expiresAt: string;
  items: CartItem[];
  subtotal: string;
  discount: string;
  fee: string;
  total: string;
  coupon: string;
  issues: string[];
};
export type Cart = {
  items: CartItem[];
  coupon: string;
  version: number;
  quote: Quote;
};
export type OrderStatus = "pending" | "confirmed" | "refused";
export type Order = {
  id: string;
  userId: string;
  status: OrderStatus;
  date: string;
  items: CartItem[];
  subtotal: string;
  discount: string;
  fee: string;
  total: string;
  wallet: string;
  walletId: string;
  address: string;
  network: Network;
  transactionId: string;
  version: number;
  refusalReason?: string;
};
export type OrderInput = {
  quoteId: string;
  fingerprint: string;
  walletId: string;
  provider: string;
  note?: string;
};
export type ErrorBody = {
  code: string;
  message: string;
  fields?: Record<string, string>;
  quote?: Quote;
  orderId?: string;
};
export type RealtimeEvent<T> = {
  id: string;
  resourceId: string;
  version: number;
  userId?: string;
  payload: T;
};
export type ConnectionState = "connecting" | "connected" | "disconnected";
export const scenarioNames = [
  "success",
  "empty",
  "slow",
  "out-of-order",
  "offline",
  "server-error",
  "expired-session",
  "forbidden",
  "signup-conflict",
  "validation-error",
  "invalid-coupon",
  "expired-coupon",
  "price-changed",
  "sold-out",
  "order-timeout",
  "payment-refused",
  "favorite-error",
  "wallet-refused",
] as const;
export type Scenario = (typeof scenarioNames)[number];
export type MockControl = {
  scenario: Scenario;
  latency: number;
  paymentDelay: number;
  connected: boolean;
};
