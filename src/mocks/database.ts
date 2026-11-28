import Decimal from "decimal.js";
import type {
  Cart,
  CartItem,
  ErrorBody,
  MockControl,
  Nft,
  Order,
  OrderInput,
  Profile,
  Quote,
  Scenario,
  Session,
  Wallet,
  WalletInput,
} from "../api/contracts";
import { createCatalog, createUsers, type FixtureUser } from "./fixtures";
import { emit } from "./events";

const storageKey = "kurio.mock.database.v1";
type StoredCart = {
  items: { id: string; edition: string; quantity: number }[];
  coupon: string;
  version: number;
};
type StoredOrder = Order & {
  readyAt: number;
  outcome: "confirmed" | "refused";
};
type Database = {
  revision: 2;
  catalog: Nft[];
  users: FixtureUser[];
  sessions: Record<string, { userId: string; expires: number }>;
  carts: Record<string, StoredCart>;
  orders: StoredOrder[];
  quotes: Record<string, { owner: string; quote: Quote }>;
  attempts: Record<string, { body: string; orderId: string }>;
  control: MockControl;
  expirationTriggered: boolean;
};
let database: Database | undefined;
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const defaultControl: MockControl = {
  scenario: "success",
  latency: 90,
  paymentDelay: 900,
  connected: true,
};
function seed(scenario: Scenario = "success"): Database {
  return {
    revision: 2,
    catalog: createCatalog(),
    users: createUsers(),
    sessions: {},
    carts: {},
    orders: [],
    quotes: {},
    attempts: {},
    control: { ...defaultControl, scenario },
    expirationTriggered: false,
  };
}
export function db() {
  if (!database) {
    try {
      const saved = JSON.parse(
        localStorage.getItem(storageKey) || "null",
      ) as Database | null;
      database = saved?.revision === 2 ? saved : seed();
    } catch {
      database = seed();
    }
  }
  return database;
}
export function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(db()));
  } catch {
    /* Requests remain usable when browser storage is full. */
  }
}
export function reset(scenario: Scenario = "success") {
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
  database = seed(scenario);
  save();
  return db().control;
}
export class HttpError extends Error {
  status: number;
  body: ErrorBody;
  constructor(
    status: number,
    code: string,
    message: string,
    extra: Partial<ErrorBody> = {},
  ) {
    super(message);
    this.status = status;
    this.body = { code, message, ...extra };
  }
}
export function fail(
  status: number,
  code: string,
  message: string,
  extra: Partial<ErrorBody> = {},
): never {
  throw new HttpError(status, code, message, extra);
}
export function clone<T>(value: T): T {
  return structuredClone(value);
}
export function userFromToken(
  token: string | undefined | null,
  required = true,
) {
  const session = token ? db().sessions[token] : undefined;
  if (!session || session.expires <= Date.now()) {
    if (required)
      fail(
        401,
        "SESSION_EXPIRED",
        "Sua sessão expirou. Entre novamente para continuar.",
      );
    return undefined;
  }
  return db().users.find((user) => user.id === session.userId);
}
export function auth(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "");
  return userFromToken(token);
}
export function owner(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "");
  const user = token ? userFromToken(token) : undefined;
  return user
    ? user.id
    : `guest:${request.headers.get("x-guest-id") || "anonymous"}`;
}
export function publicSession(token: string): Session {
  const session = db().sessions[token];
  const user = userFromToken(token)!;
  return {
    user: { id: user.id, profile: clone(user.profile) },
    expiresAt: new Date(session.expires).toISOString(),
  };
}
export async function hashPassword(email: string, password: string) {
  const data = new TextEncoder().encode(email.toLowerCase() + ":" + password);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
}
export function login(user: FixtureUser, guest: string | null) {
  const token = crypto.randomUUID();
  db().sessions[token] = { userId: user.id, expires: Date.now() + 30 * 60_000 };
  if (guest) {
    const guestKey = `guest:${guest}`;
    const visitor = db().carts[guestKey];
    if (visitor) {
      const target = storedCart(user.id);
      for (const item of visitor.items) {
        const existing = target.items.find(
          (entry) => entry.id === item.id && entry.edition === item.edition,
        );
        if (existing) existing.quantity += item.quantity;
        else target.items.push(clone(item));
      }
      if (!target.coupon) target.coupon = visitor.coupon;
      target.version++;
      db().carts[guestKey] = { items: [], coupon: "", version: 1 };
    }
  }
  save();
  return { ...publicSession(token), token };
}
export function storedCart(id: string): StoredCart {
  if (!db().carts[id])
    db().carts[id] = {
      items: id.startsWith("guest:")
        ? [
            { id: "emerald-ape", edition: "1/50", quantity: 1 },
            { id: "violet-nomad", edition: "1/1", quantity: 1 },
            { id: "ivory-baron", edition: "1/10", quantity: 2 },
            { id: "golden-beat", edition: "1/50", quantity: 2 },
          ]
        : [],
      coupon: "",
      version: 1,
    };
  return db().carts[id];
}
export function nftById(id: string) {
  return (
    db().catalog.find((nft) => nft.id === id) ||
    fail(404, "NFT_NOT_FOUND", "Este NFT não foi encontrado.")
  );
}
export function cartKey(id: string, edition: string) {
  return `${id}:${edition}`;
}
export function validateQuantity(
  id: string,
  edition: string,
  quantity: number,
) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99)
    fail(
      422,
      "INVALID_QUANTITY",
      "Escolha uma quantidade inteira entre 1 e 99.",
    );
  const nft = nftById(id);
  const option = nft.editions.find((item) => item.id === edition);
  if (!option || quantity > option.available)
    fail(
      409,
      "EDITION_UNAVAILABLE",
      "Essa quantidade não está mais disponível nesta edição.",
    );
}
export function quoteFor(id: string): Quote {
  const stored = storedCart(id);
  const issues: string[] = [];
  const items: CartItem[] = stored.items.map((item) => {
    const nft = nftById(item.id);
    const available =
      nft.editions.find((edition) => edition.id === item.edition)?.available ||
      0;
    if (available < item.quantity)
      issues.push(`${nft.name}: apenas ${available} edições disponíveis.`);
    return {
      ...item,
      key: cartKey(item.id, item.edition),
      nft: clone(nft),
      unitPrice: nft.price,
      lineTotal: new Decimal(nft.price).times(item.quantity).toFixed(),
      available,
    };
  });
  let subtotal = new Decimal(0);
  for (const item of items) subtotal = subtotal.plus(item.lineTotal);
  const expired = stored.coupon && db().control.scenario === "expired-coupon";
  if (expired) issues.push("O cupom expirou. Remova-o antes de continuar.");
  const discount =
    stored.coupon === "KURIO10" && !expired
      ? subtotal.times("0.1")
      : new Decimal(0);
  const fee = items.length ? new Decimal("0.016") : new Decimal(0);
  const fingerprint = JSON.stringify({
    items: items.map((item) => [
      item.id,
      item.edition,
      item.quantity,
      item.nft.price,
      item.nft.version,
      item.available,
    ]),
    coupon: stored.coupon,
    discount: discount.toFixed(),
    fee: fee.toFixed(),
    issues,
  });
  const quote: Quote = {
    id: crypto.randomUUID(),
    fingerprint,
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
    items,
    subtotal: subtotal.toFixed(),
    discount: discount.toFixed(),
    fee: fee.toFixed(),
    total: subtotal.minus(discount).plus(fee).toFixed(),
    coupon: stored.coupon,
    issues,
  };
  db().quotes[quote.id] = { owner: id, quote: clone(quote) };
  const quotes = Object.keys(db().quotes);
  if (quotes.length > 100)
    for (const key of quotes.slice(0, quotes.length - 100))
      delete db().quotes[key];
  return quote;
}
export function getCart(id: string): Cart {
  settleOrders();
  const stored = storedCart(id);
  const quote = quoteFor(id);
  save();
  return {
    items: quote.items,
    coupon: stored.coupon,
    version: stored.version,
    quote,
  };
}
export function addItem(
  id: string,
  item: { id: string; edition: string; quantity: number },
) {
  const cart = storedCart(id);
  const existing = cart.items.find(
    (entry) => entry.id === item.id && entry.edition === item.edition,
  );
  const quantity = (existing?.quantity || 0) + item.quantity;
  validateQuantity(item.id, item.edition, quantity);
  if (existing) existing.quantity = quantity;
  else cart.items.push({ ...item });
  cart.version++;
  return getCart(id);
}
export function setQuantity(id: string, key: string, quantity: number) {
  const cart = storedCart(id);
  const existing = cart.items.find(
    (item) => cartKey(item.id, item.edition) === key,
  );
  if (!existing)
    fail(404, "CART_ITEM_NOT_FOUND", "Este item já foi removido do carrinho.");
  if (!quantity) cart.items = cart.items.filter((item) => item !== existing);
  else {
    validateQuantity(existing.id, existing.edition, quantity);
    existing.quantity = quantity;
  }
  cart.version++;
  return getCart(id);
}
export function setCoupon(id: string, code: string) {
  const normalized = code.trim().toUpperCase();
  if (
    normalized === "EXPIRADO" ||
    (normalized && db().control.scenario === "expired-coupon")
  )
    fail(422, "COUPON_EXPIRED", "Este cupom expirou.", {
      fields: { coupon: "Este cupom expirou." },
    });
  if (
    normalized &&
    (normalized !== "KURIO10" || db().control.scenario === "invalid-coupon")
  )
    fail(422, "COUPON_INVALID", "Código promocional inválido.", {
      fields: { coupon: "Código promocional inválido." },
    });
  const cart = storedCart(id);
  cart.coupon = normalized;
  cart.version++;
  return getCart(id);
}
export function updateNft(
  id: string,
  changes: { price?: string; available?: number },
  options: { duplicate?: boolean; stale?: boolean } = {},
) {
  const nft = nftById(id);
  const previous = clone(nft);
  if (changes.price !== undefined) {
    if (!new Decimal(changes.price).isPositive())
      fail(422, "INVALID_PRICE", "Preço inválido.");
    nft.price = new Decimal(changes.price).toFixed();
  }
  if (changes.available !== undefined)
    for (const edition of nft.editions)
      edition.available = Math.max(0, Math.floor(changes.available));
  nft.version++;
  save();
  const event = {
    id: crypto.randomUUID(),
    resourceId: nft.id,
    version: nft.version,
    payload: clone(nft),
  };
  emit({ type: "nft.updated", data: event });
  if (options.duplicate) emit({ type: "nft.updated", data: event });
  if (options.stale)
    emit({
      type: "nft.updated",
      data: {
        ...event,
        id: crypto.randomUUID(),
        version: previous.version,
        payload: previous,
      },
    });
  return nft;
}
export function createOrder(userId: string, input: OrderInput, key: string) {
  if (!key || key.length < 8)
    fail(
      422,
      "IDEMPOTENCY_REQUIRED",
      "A tentativa de compra precisa de uma chave de idempotência.",
    );
  const attemptKey = `${userId}:${key}`;
  const body = JSON.stringify(input);
  const previous = db().attempts[attemptKey];
  if (previous) {
    if (previous.body !== body)
      fail(
        409,
        "IDEMPOTENCY_CONFLICT",
        "Esta chave já foi usada com outro conteúdo.",
      );
    settleOrders();
    return clone(db().orders.find((order) => order.id === previous.orderId)!);
  }
  const savedQuote = db().quotes[input.quoteId];
  if (!savedQuote || savedQuote.owner !== userId)
    fail(409, "QUOTE_EXPIRED", "Atualize a cotação antes de confirmar.");
  const current = quoteFor(userId);
  if (!current.items.length)
    fail(422, "EMPTY_CART", "Seu carrinho está vazio.");
  if (
    savedQuote.quote.fingerprint !== current.fingerprint ||
    input.fingerprint !== current.fingerprint ||
    new Date(savedQuote.quote.expiresAt).getTime() <= Date.now() ||
    current.issues.length
  )
    fail(
      409,
      "QUOTE_CHANGED",
      "A cotação mudou. Revise os valores e confirme novamente.",
      { quote: current },
    );
  const user = db().users.find((entry) => entry.id === userId)!;
  const wallet = user.wallets.find((entry) => entry.id === input.walletId);
  if (!wallet)
    fail(422, "WALLET_REQUIRED", "Selecione uma carteira cadastrada.");
  const id = crypto.randomUUID();
  const order: StoredOrder = {
    id,
    userId,
    status: "pending",
    date: new Date().toISOString(),
    items: clone(savedQuote.quote.items),
    subtotal: current.subtotal,
    discount: current.discount,
    fee: current.fee,
    total: current.total,
    wallet: input.provider,
    walletId: wallet.id,
    address: wallet.address,
    network: wallet.network,
    transactionId: `sim-${id}`,
    version: 1,
    readyAt: Date.now() + db().control.paymentDelay,
    outcome:
      db().control.scenario === "payment-refused" ? "refused" : "confirmed",
  };
  db().orders.unshift(order);
  db().attempts[attemptKey] = { body, orderId: id };
  save();
  schedule(order);
  return clone(order);
}
function schedule(order: StoredOrder) {
  if (order.status !== "pending" || timers.has(order.id)) return;
  timers.set(
    order.id,
    setTimeout(
      () => {
        timers.delete(order.id);
        settleOrders();
      },
      Math.max(0, order.readyAt - Date.now()),
    ),
  );
}
export function settleOrders() {
  for (const order of db().orders) {
    if (order.status !== "pending") continue;
    if (order.readyAt > Date.now()) {
      schedule(order);
      continue;
    }
    const stockAvailable = order.items.every(
      (item) =>
        (nftById(item.id).editions.find(
          (edition) => edition.id === item.edition,
        )?.available || 0) >= item.quantity,
    );
    order.status =
      order.outcome === "confirmed" && stockAvailable ? "confirmed" : "refused";
    order.version++;
    if (order.status === "confirmed") {
      const cart = storedCart(order.userId);
      for (const purchased of order.items) {
        const nft = nftById(purchased.id);
        const edition = nft.editions.find(
          (entry) => entry.id === purchased.edition,
        )!;
        edition.available -= purchased.quantity;
        nft.version++;
        emit({
          type: "nft.updated",
          data: {
            id: crypto.randomUUID(),
            resourceId: nft.id,
            version: nft.version,
            payload: clone(nft),
          },
        });
        const item = cart.items.find(
          (entry) => cartKey(entry.id, entry.edition) === purchased.key,
        );
        if (item)
          item.quantity = Math.max(0, item.quantity - purchased.quantity);
      }
      cart.items = cart.items.filter((item) => item.quantity > 0);
      cart.version++;
      if (!cart.items.length) cart.coupon = "";
    } else
      order.refusalReason = stockAvailable
        ? "A carteira recusou o pagamento na simulação. Seus itens foram preservados."
        : "A edição esgotou antes da confirmação. Seus itens foram preservados.";
    save();
    emit({
      type: "order.updated",
      data: {
        id: crypto.randomUUID(),
        userId: order.userId,
        resourceId: order.id,
        version: order.version,
        payload: publicOrder(order),
      },
    });
  }
}
export function publicOrder(order: StoredOrder): Order {
  const { readyAt: _readyAt, outcome: _outcome, ...snapshot } = clone(order);
  return snapshot;
}
export function ordersFor(userId: string) {
  settleOrders();
  return db()
    .orders.filter((order) => order.userId === userId)
    .map(publicOrder);
}
export function orderFor(userId: string, id: string) {
  settleOrders();
  const order = db().orders.find((entry) => entry.id === id);
  if (!order) fail(404, "ORDER_NOT_FOUND", "Pedido não encontrado.");
  if (order.userId !== userId)
    fail(403, "ORDER_FORBIDDEN", "Você não tem acesso a este pedido.");
  return publicOrder(order);
}
export function saveProfile(userId: string, profile: Profile) {
  const user = db().users.find((entry) => entry.id === userId)!;
  if (
    db().users.some(
      (entry) =>
        entry.id !== userId &&
        (entry.profile.username.toLowerCase() ===
          profile.username.toLowerCase() ||
          entry.profile.email.toLowerCase() === profile.email.toLowerCase()),
    )
  )
    fail(
      409,
      "PROFILE_CONFLICT",
      "Este e-mail ou nome de usuário já está em uso.",
    );
  user.profile = clone(profile);
  save();
  return user.profile;
}
export function saveWallet(
  userId: string,
  input: WalletInput,
  id?: string,
): Wallet {
  const user = db().users.find((entry) => entry.id === userId)!;
  const existing = id
    ? user.wallets.find((wallet) => wallet.id === id)
    : undefined;
  if (id && !existing)
    fail(404, "WALLET_NOT_FOUND", "Carteira não encontrada.");
  if (input.primary) for (const wallet of user.wallets) wallet.primary = false;
  const wallet: Wallet = { ...input, id: id || crypto.randomUUID() };
  if (existing)
    user.wallets = user.wallets.map((entry) =>
      entry.id === id ? wallet : entry,
    );
  else user.wallets.push(wallet);
  save();
  return wallet;
}
