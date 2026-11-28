import axios from "axios";
import type {
  AuthResult,
  Cart,
  Catalog,
  CatalogParams,
  ErrorBody,
  MockControl,
  Nft,
  Order,
  OrderInput,
  Profile,
  Scenario,
  Session,
  Wallet,
  WalletInput,
} from "./contracts";

const tokenKey = "kurio.token";
export function sessionToken() {
  return localStorage.getItem(tokenKey);
}
export function setSessionToken(token: string | null) {
  if (token) localStorage.setItem(tokenKey, token);
  else localStorage.removeItem(tokenKey);
}
export function guestId() {
  let id = localStorage.getItem("kurio.guest");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("kurio.guest", id);
  }
  return id;
}
export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  timeout: 5000,
  headers: { "Content-Type": "application/json" },
});
http.interceptors.request.use((config) => {
  const token = sessionToken();
  if (token && !config.headers.Authorization)
    config.headers.Authorization = `Bearer ${token}`;
  config.headers["X-Guest-Id"] = guestId();
  return config;
});
http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      !error.config?.url?.match(/auth|session/) &&
      error.config?.headers.Authorization === `Bearer ${sessionToken()}`
    )
      window.dispatchEvent(new CustomEvent("kurio:session-expired"));
    return Promise.reject(error);
  },
);
export function errorBody(error: unknown): ErrorBody {
  if (axios.isAxiosError<ErrorBody>(error))
    return (
      error.response?.data || {
        code: error.code || "NETWORK_ERROR",
        message:
          error.code === "ECONNABORTED"
            ? "A resposta demorou mais que o esperado. Tente novamente."
            : "Sem conexão. Confira sua rede e tente novamente.",
      }
    );
  return {
    code: "UNKNOWN",
    message:
      error instanceof Error
        ? error.message
        : "Não foi possível concluir a operação.",
  };
}
export function isUnauthorized(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

export const api = {
  async session(signal?: AbortSignal): Promise<Session | null> {
    const token = sessionToken();
    if (!token) return null;
    try {
      return (await http.get<Session>("/session", { signal })).data;
    } catch (error) {
      if (isUnauthorized(error)) {
        if (sessionToken() === token) setSessionToken(null);
        return null;
      }
      throw error;
    }
  },
  async login(identifier: string, password: string) {
    return (
      await http.post<AuthResult>("/auth/login", { identifier, password })
    ).data;
  },
  async register(username: string, email: string, password: string) {
    return (
      await http.post<AuthResult>("/auth/register", {
        username,
        email,
        password,
      })
    ).data;
  },
  async logout() {
    const token = sessionToken();
    await http.post("/auth/logout", undefined, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },
  async nfts(params: CatalogParams, signal?: AbortSignal) {
    return (await http.get<Catalog>("/nfts", { params, signal })).data;
  },
  async nft(id: string, signal?: AbortSignal) {
    return (await http.get<Nft>(`/nfts/${encodeURIComponent(id)}`, { signal }))
      .data;
  },
  async favorites(signal?: AbortSignal) {
    return (await http.get<Nft[]>("/favorites", { signal })).data;
  },
  async favorite(id: string, enabled: boolean) {
    if (enabled) await http.put(`/favorites/${id}`);
    else await http.delete(`/favorites/${id}`);
  },
  async cart(signal?: AbortSignal) {
    return (await http.get<Cart>("/cart", { signal })).data;
  },
  async addItem(id: string, edition: string, quantity: number) {
    return (await http.post<Cart>("/cart/items", { id, edition, quantity }))
      .data;
  },
  async quantity(key: string, quantity: number) {
    return (
      await http.patch<Cart>(`/cart/items/${encodeURIComponent(key)}`, {
        quantity,
      })
    ).data;
  },
  async removeItem(key: string) {
    return (await http.delete<Cart>(`/cart/items/${encodeURIComponent(key)}`))
      .data;
  },
  async coupon(code: string) {
    return (await http.put<Cart>("/cart/coupon", { code })).data;
  },
  async quote() {
    return (await http.post<Cart>("/quotes")).data;
  },
  async orders(signal?: AbortSignal) {
    return (await http.get<Order[]>("/orders", { signal })).data;
  },
  async order(id: string, signal?: AbortSignal) {
    return (
      await http.get<Order>(`/orders/${encodeURIComponent(id)}`, { signal })
    ).data;
  },
  async createOrder(input: OrderInput, key: string) {
    return (
      await http.post<Order>("/orders", input, {
        headers: { "Idempotency-Key": key },
        timeout: 3500,
      })
    ).data;
  },
  async profile(signal?: AbortSignal) {
    return (await http.get<Profile>("/profile", { signal })).data;
  },
  async saveProfile(profile: Profile) {
    return (await http.put<Profile>("/profile", profile)).data;
  },
  async password(currentPassword: string, newPassword: string) {
    await http.put("/profile/password", { currentPassword, newPassword });
  },
  async wallets(signal?: AbortSignal) {
    return (await http.get<Wallet[]>("/wallets", { signal })).data;
  },
  async saveWallet(input: WalletInput, id?: string) {
    return id
      ? (await http.put<Wallet>(`/wallets/${id}`, input)).data
      : (await http.post<Wallet>("/wallets", input)).data;
  },
  async connectWallet(
    id: string,
    outcome: "connect" | "refuse" | "disconnect",
  ) {
    return (
      await http.post<{ connected: boolean; wallet: Wallet }>(
        `/wallets/${id}/connection`,
        { outcome },
      )
    ).data;
  },
  async controls() {
    return (await http.get<MockControl>("/__mock/control")).data;
  },
  async reset(scenario: Scenario = "success") {
    return (await http.post<MockControl>("/__mock/reset", { scenario })).data;
  },
  async configure(control: Partial<MockControl>) {
    return (await http.patch<MockControl>("/__mock/control", control)).data;
  },
  async event(input: {
    type: string;
    id?: string;
    price?: string;
    available?: number;
    duplicate?: boolean;
    stale?: boolean;
  }) {
    await http.post("/__mock/events", input);
  },
};
