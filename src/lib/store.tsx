import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type SetStateAction,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import {
  api,
  errorBody,
  guestId,
  sessionToken,
  setSessionToken,
} from "../api/client";
import type {
  AuthResult,
  Nft,
  OrderInput,
  Profile,
  Session,
  WalletInput,
} from "../api/contracts";
import { sessionOptions } from "../api/queries";
import { useRealtime } from "../api/realtime";
import type { AccountNavigation } from "./account-navigation";
import { readStorage, writeStorage } from "./utils";
export type { CartItem, Profile, Wallet, Order } from "../api/contracts";
export const emptyProfile: Profile = {
  displayName: "",
  username: "",
  email: "",
  walletName: "",
  ens: "",
};
const emptyNavigation: AccountNavigation = {
  lastPath: "/perfil",
  scrollLeft: 0,
  sections: {},
};

function useStoreValue(session: Session | null) {
  const client = useQueryClient();
  const router = useRouter();
  const userId = session?.user.id;
  const owner = userId || `guest:${guestId()}`;
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const privateKey = useMemo(() => ["private", userId] as const, [userId]);
  const cartKey = useMemo(() => ["cart", owner] as const, [owner]);
  const [toast, setToast] = useState("");
  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(timer);
  }, [toast]);
  const navigationKey = `kurio.navigation:${owner}`;
  const [accountNavigation, setAccountNavigation] = useState<AccountNavigation>(
    () => readStorage(navigationKey, emptyNavigation),
  );
  useEffect(
    () => writeStorage(navigationKey, accountNavigation),
    [navigationKey, accountNavigation],
  );
  const cartQuery = useQuery({
    queryKey: cartKey,
    queryFn: ({ signal }) => api.cart(signal),
  });
  const favoritesQuery = useQuery({
    queryKey: [...privateKey, "favorites"],
    queryFn: ({ signal }) => api.favorites(signal),
    enabled: Boolean(userId),
  });
  const profileQuery = useQuery({
    queryKey: [...privateKey, "profile"],
    queryFn: ({ signal }) => api.profile(signal),
    enabled: Boolean(userId),
  });
  const walletsQuery = useQuery({
    queryKey: [...privateKey, "wallets"],
    queryFn: ({ signal }) => api.wallets(signal),
    enabled: Boolean(userId),
  });
  const ordersQuery = useQuery({
    queryKey: [...privateKey, "orders"],
    queryFn: ({ signal }) => api.orders(signal),
    enabled: Boolean(userId),
  });
  const connection = useRealtime(owner, userId, notify);
  const cartMutation = useMutation({
    mutationFn: async (
      action:
        | { type: "add"; nft: Nft; quantity: number; edition: string }
        | { type: "quantity"; key: string; quantity: number },
    ) =>
      action.type === "add"
        ? api.addItem(action.nft.id, action.edition, action.quantity)
        : action.quantity > 0
          ? api.quantity(action.key, action.quantity)
          : api.removeItem(action.key),
    onSuccess: (data) => {
      if (mounted.current) client.setQueryData(cartKey, data);
    },
    onError: (error) => {
      if (mounted.current) notify(errorBody(error).message);
    },
  });
  async function addToCart(nft: Nft, quantity = 1, edition = nft.edition) {
    try {
      await cartMutation.mutateAsync({ type: "add", nft, quantity, edition });
      if (mounted.current) notify(`${nft.name} adicionado ao carrinho`);
      return true;
    } catch {
      return false;
    }
  }
  async function setQuantity(key: string, quantity: number) {
    try {
      await cartMutation.mutateAsync({ type: "quantity", key, quantity });
      return true;
    } catch {
      return false;
    }
  }
  const favoriteMutation = useMutation({
    mutationFn: (input: { id: string; enabled: boolean }) =>
      api.favorite(input.id, input.enabled),
    onMutate: async (input) => {
      await client.cancelQueries({ queryKey: [...privateKey, "favorites"] });
      const previous =
        client.getQueryData<Nft[]>([...privateKey, "favorites"]) || [];
      const nft =
        client.getQueryData<Nft>(["nft", input.id]) ||
        client
          .getQueriesData<{ items: Nft[] }>({ queryKey: ["nfts"] })
          .flatMap(([, data]) => data?.items || [])
          .find((nft) => nft.id === input.id);
      client.setQueryData<Nft[]>(
        [...privateKey, "favorites"],
        input.enabled && nft
          ? [...previous, nft]
          : previous.filter((nft) => nft.id !== input.id),
      );
      return { previous };
    },
    onError: (error, _input, context) => {
      if (mounted.current) {
        client.setQueryData(
          [...privateKey, "favorites"],
          context?.previous || [],
        );
        notify(errorBody(error).message);
      }
    },
    onSettled: () => {
      if (mounted.current)
        void client.invalidateQueries({
          queryKey: [...privateKey, "favorites"],
        });
    },
  });
  function toggleFavorite(id: string) {
    if (!userId) {
      void router.navigate({
        to: "/entrar",
        search: { redirect: router.state.location.href },
      });
      return;
    }
    const enabled = !(favoritesQuery.data || []).some((nft) => nft.id === id);
    favoriteMutation.mutate({ id, enabled });
  }
  const couponMutation = useMutation({
    mutationFn: api.coupon,
    onSuccess: (data) => {
      if (mounted.current) client.setQueryData(cartKey, data);
    },
  });
  const profileMutation = useMutation({
    mutationFn: api.saveProfile,
    onSuccess: (data) => {
      if (mounted.current) {
        client.setQueryData([...privateKey, "profile"], data);
        client.setQueryData<Session>(["session"], (old) =>
          old ? { ...old, user: { ...old.user, profile: data } } : old,
        );
      }
    },
  });
  const walletMutation = useMutation({
    mutationFn: ({ input, id }: { input: WalletInput; id?: string }) =>
      api.saveWallet(input, id),
    onSuccess: () => {
      if (mounted.current)
        void client.invalidateQueries({ queryKey: [...privateKey, "wallets"] });
    },
  });
  const [purchaseBusy, setPurchaseBusy] = useState(false);
  const purchaseLock = useRef(false);
  async function refreshQuote() {
    const next = await api.quote();
    client.setQueryData(cartKey, next);
    return next;
  }
  async function completeOrder(
    input: { walletId: string; provider: string; note?: string },
    acceptedFingerprint: string,
  ) {
    if (purchaseLock.current) return null;
    purchaseLock.current = true;
    setPurchaseBusy(true);
    const attemptKey = `kurio.purchase:${userId}`;
    try {
      let attempt = readStorage<{ key: string; input: OrderInput } | null>(
        attemptKey,
        null,
      );
      if (!attempt) {
        const current = await refreshQuote();
        if (current.quote.issues.length)
          throw new Error(current.quote.issues.join(" "));
        if (current.quote.fingerprint !== acceptedFingerprint)
          return { review: current.quote };
        attempt = {
          key: crypto.randomUUID(),
          input: {
            ...input,
            quoteId: current.quote.id,
            fingerprint: current.quote.fingerprint,
          },
        };
        writeStorage(attemptKey, attempt);
      }
      const order = await api.createOrder(attempt.input, attempt.key);
      client.setQueryData([...privateKey, "order", order.id], order);
      void client.invalidateQueries({ queryKey: [...privateKey, "orders"] });
      writeStorage(attemptKey, null);
      return { order };
    } catch (error) {
      const body = errorBody(error);
      if (
        body.code === "QUOTE_CHANGED" ||
        body.code === "QUOTE_EXPIRED" ||
        body.code === "VALIDATION_ERROR" ||
        body.code === "WALLET_REQUIRED" ||
        body.code === "EMPTY_CART" ||
        body.code === "IDEMPOTENCY_CONFLICT"
      )
        writeStorage(attemptKey, null);
      throw error;
    } finally {
      purchaseLock.current = false;
      if (mounted.current) setPurchaseBusy(false);
    }
  }
  async function logout() {
    const request = api.logout().catch(() => {
      if (!sessionToken()) notify("Sessão encerrada neste dispositivo.");
    });
    void client.cancelQueries({ queryKey: ["session"] });
    void client.cancelQueries({ queryKey: ["private"] });
    void client.cancelQueries({ queryKey: ["cart"] });
    client.removeQueries({ queryKey: ["private"] });
    client.removeQueries({ queryKey: ["cart"] });
    setSessionToken(null);
    client.setQueryData(["session"], null);
    await router.navigate({ to: "/" });
    await request;
  }
  async function authenticated(result: AuthResult) {
    await client.cancelQueries({ queryKey: ["session"] });
    await client.cancelQueries({ queryKey: ["private"] });
    client.removeQueries({ queryKey: ["private"] });
    client.removeQueries({ queryKey: ["cart"] });
    setSessionToken(result.token);
    client.setQueryData(["session"], {
      user: result.user,
      expiresAt: result.expiresAt,
    });
  }
  const quote = cartQuery.data?.quote;
  return {
    user: session?.user,
    signedIn: Boolean(userId),
    session,
    logout,
    login: async (identifier: string, password: string) =>
      authenticated(await api.login(identifier, password)),
    register: async (username: string, email: string, password: string) =>
      authenticated(await api.register(username, email, password)),
    cart: cartQuery.data?.items || [],
    cartLoading: cartQuery.isPending,
    cartError: cartQuery.error,
    cartRefreshing: cartQuery.isFetching && !cartQuery.isPending,
    refetchCart: cartQuery.refetch,
    cartBusy: cartMutation.isPending,
    addToCart,
    setQuantity,
    subtotal: quote?.subtotal || "0",
    discount: quote?.discount || "0",
    fee: quote?.fee || "0",
    total: quote?.total || "0",
    quote,
    coupon: cartQuery.data?.coupon || "",
    setCoupon: couponMutation.mutateAsync,
    couponBusy: couponMutation.isPending,
    refreshQuote,
    favorites: (favoritesQuery.data || []).map((nft) => nft.id),
    favoriteNfts: favoritesQuery.data || [],
    favoritesLoading: favoritesQuery.isPending && Boolean(userId),
    favoritesError: favoritesQuery.error,
    refetchFavorites: favoritesQuery.refetch,
    toggleFavorite,
    profile: profileQuery.data || session?.user.profile || emptyProfile,
    profileLoading: profileQuery.isPending && Boolean(userId),
    profileError: profileQuery.error,
    refetchProfile: profileQuery.refetch,
    setProfile: profileMutation.mutateAsync,
    profileBusy: profileMutation.isPending,
    savePassword: api.password,
    wallets: walletsQuery.data || [],
    walletsLoading: walletsQuery.isPending && Boolean(userId),
    walletsError: walletsQuery.error,
    refetchWallets: walletsQuery.refetch,
    saveWallet: (input: WalletInput, id?: string) =>
      walletMutation.mutateAsync({ input, id }),
    walletBusy: walletMutation.isPending,
    orders: ordersQuery.data || [],
    ordersLoading: ordersQuery.isPending && Boolean(userId),
    ordersError: ordersQuery.error,
    refetchOrders: ordersQuery.refetch,
    completeOrder,
    purchaseBusy,
    connection,
    accountNavigation,
    setAccountNavigation: (action: SetStateAction<AccountNavigation>) =>
      setAccountNavigation(action),
    toast,
    notify,
  };
}
const StoreContext = createContext<ReturnType<typeof useStoreValue> | null>(
  null,
);
function StoreValue({
  session,
  children,
}: {
  session: Session | null;
  children: ReactNode;
}) {
  const value = useStoreValue(session);
  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}
export function StoreProvider({ children }: { children: ReactNode }) {
  const query = useQuery({ ...sessionOptions, refetchInterval: 15_000 });
  const client = useQueryClient();
  const router = useRouter();
  const previous = useRef<string | undefined>(undefined);
  useEffect(() => {
    const expired = () => {
      void client.cancelQueries({ queryKey: ["private"] });
      client.removeQueries({ queryKey: ["private"] });
      client.removeQueries({ queryKey: ["cart"] });
      setSessionToken(null);
      client.setQueryData(["session"], null);
      void router.invalidate();
    };
    window.addEventListener("kurio:session-expired", expired);
    return () => window.removeEventListener("kurio:session-expired", expired);
  }, [client, router]);
  useEffect(() => {
    if (previous.current && !query.data?.user.id && !query.isPending) {
      client.removeQueries({ queryKey: ["private"] });
      client.removeQueries({ queryKey: ["cart"] });
      void router.invalidate();
    }
    previous.current = query.data?.user.id;
  }, [query.data?.user.id, query.isPending, client, router]);
  const session = query.data || null;
  return (
    <StoreValue key={session?.user.id || "guest"} session={session}>
      {children}
    </StoreValue>
  );
}
export function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error("StoreProvider is required");
  return store;
}
