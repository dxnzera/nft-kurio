import { http, HttpResponse, delay } from "msw";
import { z } from "zod";
import Decimal from "decimal.js";
import {
  categories,
  networks,
  scenarioNames,
  type OrderInput,
} from "../api/contracts";
import {
  profileSchema,
  validationFields,
  walletSchema,
} from "../lib/validation";
import * as database from "./database";
import { emit } from "./events";

type Handler = (
  request: Request,
  params: Record<string, string | readonly string[] | undefined>,
) => Promise<Response> | Response;
const failures = new Set<string>();
async function gate(request: Request) {
  const url = new URL(request.url);
  const control = database.db().control;
  if (url.pathname.includes("/__mock/")) return;
  let latency = control.scenario === "slow" ? 1400 : control.latency;
  if (control.scenario === "out-of-order" && url.pathname.endsWith("/nfts"))
    latency = (url.searchParams.get("q") || "").length < 3 ? 1100 : 100;
  await delay(latency);
  if (control.scenario === "offline") throw new TypeError("SIMULATED_OFFLINE");
  if (
    control.scenario === "server-error" &&
    !url.pathname.match(/auth|session/)
  )
    database.fail(
      503,
      "TEMPORARILY_UNAVAILABLE",
      "O serviço está temporariamente indisponível. Tente novamente.",
    );
  if (
    control.scenario === "forbidden" &&
    url.pathname.match(/profile|wallets|favorites|orders/)
  )
    database.fail(
      403,
      "FORBIDDEN",
      "Você não tem permissão para acessar este recurso.",
    );
  if (
    control.scenario === "expired-session" &&
    !database.db().expirationTriggered &&
    request.headers.has("authorization") &&
    !url.pathname.match(/auth|session/)
  ) {
    for (const session of Object.values(database.db().sessions))
      session.expires = Date.now() - 1;
    database.db().expirationTriggered = true;
    database.save();
  }
}
function wrap(handler: Handler) {
  return async ({
    request,
    params,
  }: {
    request: Request;
    params: Record<string, string | readonly string[] | undefined>;
  }) => {
    try {
      await gate(request);
      return await handler(request, params);
    } catch (error) {
      if (error instanceof database.HttpError)
        return HttpResponse.json(error.body, { status: error.status });
      if (error instanceof TypeError && error.message === "SIMULATED_OFFLINE")
        return HttpResponse.error();
      console.error(error);
      return HttpResponse.json(
        {
          code: "SERVER_ERROR",
          message: "Não foi possível processar a solicitação.",
        },
        { status: 500 },
      );
    }
  };
}
function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    database.fail(422, "VALIDATION_ERROR", "Revise os campos destacados.", {
      fields: validationFields(parsed.error),
    });
  return parsed.data;
}
function user(request: Request) {
  return database.auth(request)!;
}
const stringParam = (value: string | readonly string[] | undefined) =>
  String(value || "");
const itemSchema = z.object({
  id: z.string(),
  edition: z.string(),
  quantity: z.number().int().min(1).max(99),
});

export const handlers = [
  http.get(
    "*/api/session",
    wrap((request) => {
      const token =
        request.headers.get("authorization")?.replace(/^Bearer /, "") || "";
      return HttpResponse.json(database.publicSession(token));
    }),
  ),
  http.post(
    "*/api/auth/login",
    wrap(async (request) => {
      const input = parse(
        z.object({
          identifier: z.string().min(1),
          password: z.string().min(1),
        }),
        await request.json(),
      );
      const identifier = input.identifier.trim().toLowerCase();
      const found = database
        .db()
        .users.find(
          (entry) =>
            entry.profile.username.toLowerCase() === identifier ||
            entry.profile.email.toLowerCase() === identifier,
        );
      if (
        !found ||
        found.passwordHash !==
          (await database.hashPassword(
            found.passwordSalt || found.profile.email,
            input.password,
          ))
      )
        database.fail(
          401,
          "INVALID_CREDENTIALS",
          "Usuário ou senha incorretos.",
          { fields: { password: "Confira suas credenciais." } },
        );
      return HttpResponse.json(
        database.login(found, request.headers.get("x-guest-id")),
      );
    }),
  ),
  http.post(
    "*/api/auth/register",
    wrap(async (request) => {
      const input = parse(
        z.object({
          username: z.string().trim().min(3),
          email: z.email(),
          password: z.string().min(6),
        }),
        await request.json(),
      );
      if (
        database.db().control.scenario === "signup-conflict" ||
        database
          .db()
          .users.some(
            (entry) =>
              entry.profile.username.toLowerCase() ===
                input.username.toLowerCase() ||
              entry.profile.email.toLowerCase() === input.email.toLowerCase(),
          )
      )
        database.fail(
          409,
          "ACCOUNT_CONFLICT",
          "Este e-mail ou usuário já está cadastrado.",
          { fields: { email: "Este e-mail ou usuário já está cadastrado." } },
        );
      const account = {
        id: crypto.randomUUID(),
        profile: {
          displayName: input.username,
          username: input.username,
          email: input.email.toLowerCase(),
          walletName: "",
          ens: "",
        },
        passwordHash: await database.hashPassword(input.email, input.password),
        passwordSalt: input.email.toLowerCase(),
        favorites: [],
        wallets: [],
      };
      database.db().users.push(account);
      return HttpResponse.json(
        database.login(account, request.headers.get("x-guest-id")),
        { status: 201 },
      );
    }),
  ),
  http.post(
    "*/api/auth/logout",
    wrap((request) => {
      const token = request.headers
        .get("authorization")
        ?.replace(/^Bearer /, "");
      if (token) delete database.db().sessions[token];
      database.save();
      return new HttpResponse(null, { status: 204 });
    }),
  ),
  http.get(
    "*/api/nfts",
    wrap((request) => {
      const search = new URL(request.url).searchParams;
      let items = [...database.db().catalog];
      const facets = {
        categories: Object.fromEntries(
          categories.map((category) => [
            category,
            items.filter((item) => item.category === category).length,
          ]),
        ),
        networks: Object.fromEntries(
          networks.map((network) => [
            network,
            items.filter((item) => item.network === network).length,
          ]),
        ),
      };
      if (database.db().control.scenario === "empty") items = [];
      const q = search.get("q")?.toLowerCase();
      if (q)
        items = items.filter((item) => item.name.toLowerCase().includes(q));
      if (search.get("category"))
        items = items.filter(
          (item) => item.category === search.get("category"),
        );
      if (search.get("network"))
        items = items.filter((item) => item.network === search.get("network"));
      if (search.get("min"))
        items = items.filter((item) =>
          new Decimal(item.price).gte(search.get("min")!),
        );
      if (search.get("max"))
        items = items.filter((item) =>
          new Decimal(item.price).lte(search.get("max")!),
        );
      if (search.get("ids")) {
        const ids = search.get("ids")!.split(",");
        items = items.filter((item) => ids.includes(item.id));
      }
      if (search.get("tab") === "new") items.reverse();
      if (search.get("tab") === "hot")
        items = items.filter(
          (item) => item.rare || new Decimal(item.price).gt("1.5"),
        );
      if (search.get("sort") === "low")
        items.sort((a, b) => new Decimal(a.price).comparedTo(b.price));
      if (search.get("sort") === "high")
        items.sort((a, b) => new Decimal(b.price).comparedTo(a.price));
      const limit = Math.max(1, Math.min(40, Number(search.get("limit")) || 9));
      const pages = Math.ceil(items.length / limit);
      const page = Math.max(
        1,
        Math.min(pages || 1, Number(search.get("page")) || 1),
      );
      return HttpResponse.json({
        items: items.slice((page - 1) * limit, page * limit),
        total: items.length,
        page,
        pages,
        facets,
      });
    }),
  ),
  http.get(
    "*/api/nfts/:id",
    wrap((_request, params) =>
      HttpResponse.json(
        database.clone(database.nftById(stringParam(params.id))),
      ),
    ),
  ),
  http.get(
    "*/api/favorites",
    wrap((request) =>
      HttpResponse.json(
        user(request).favorites.map((id) => database.nftById(id)),
      ),
    ),
  ),
  http.put(
    "*/api/favorites/:id",
    wrap((request, params) => {
      const account = user(request);
      if (
        database.db().control.scenario === "favorite-error" &&
        !failures.has("favorite")
      ) {
        failures.add("favorite");
        database.fail(
          503,
          "FAVORITE_FAILED",
          "Não foi possível salvar. Sua lista foi restaurada; tente novamente.",
        );
      }
      const id = database.nftById(stringParam(params.id)).id;
      if (!account.favorites.includes(id)) account.favorites.push(id);
      database.save();
      return new HttpResponse(null, { status: 204 });
    }),
  ),
  http.delete(
    "*/api/favorites/:id",
    wrap((request, params) => {
      const account = user(request);
      if (
        database.db().control.scenario === "favorite-error" &&
        !failures.has("favorite")
      ) {
        failures.add("favorite");
        database.fail(
          503,
          "FAVORITE_FAILED",
          "Não foi possível remover. Sua lista foi restaurada; tente novamente.",
        );
      }
      account.favorites = account.favorites.filter((id) => id !== params.id);
      database.save();
      return new HttpResponse(null, { status: 204 });
    }),
  ),
  http.get(
    "*/api/cart",
    wrap((request) =>
      HttpResponse.json(database.getCart(database.owner(request))),
    ),
  ),
  http.post(
    "*/api/cart/items",
    wrap(async (request) =>
      HttpResponse.json(
        database.addItem(
          database.owner(request),
          parse(itemSchema, await request.json()),
        ),
        { status: 201 },
      ),
    ),
  ),
  http.patch(
    "*/api/cart/items/:key",
    wrap(async (request, params) => {
      const input = parse(
        z.object({ quantity: z.number().int().min(0).max(99) }),
        await request.json(),
      );
      return HttpResponse.json(
        database.setQuantity(
          database.owner(request),
          stringParam(params.key),
          input.quantity,
        ),
      );
    }),
  ),
  http.delete(
    "*/api/cart/items/:key",
    wrap((request, params) =>
      HttpResponse.json(
        database.setQuantity(
          database.owner(request),
          stringParam(params.key),
          0,
        ),
      ),
    ),
  ),
  http.put(
    "*/api/cart/coupon",
    wrap(async (request) => {
      const input = parse(z.object({ code: z.string() }), await request.json());
      return HttpResponse.json(
        database.setCoupon(database.owner(request), input.code),
      );
    }),
  ),
  http.post(
    "*/api/quotes",
    wrap((request) => {
      const owner = database.owner(request);
      const first = database.storedCart(owner).items[0];
      if (
        first &&
        !failures.has("quote-change") &&
        ["price-changed", "sold-out"].includes(database.db().control.scenario)
      ) {
        failures.add("quote-change");
        database.updateNft(
          first.id,
          database.db().control.scenario === "sold-out"
            ? { available: 0 }
            : {
                price: new Decimal(database.nftById(first.id).price)
                  .plus("0.2")
                  .toFixed(),
              },
        );
      }
      return HttpResponse.json(database.getCart(owner));
    }),
  ),
  http.get(
    "*/api/orders",
    wrap((request) => HttpResponse.json(database.ordersFor(user(request).id))),
  ),
  http.get(
    "*/api/orders/:id",
    wrap((request, params) =>
      HttpResponse.json(
        database.orderFor(user(request).id, stringParam(params.id)),
      ),
    ),
  ),
  http.post(
    "*/api/orders",
    wrap(async (request) => {
      const account = user(request);
      const input = parse(
        z.object({
          quoteId: z.string(),
          fingerprint: z.string(),
          walletId: z.string(),
          provider: z.string(),
          note: z.string().optional(),
        }),
        await request.json(),
      ) as OrderInput;
      const key = request.headers.get("idempotency-key") || "";
      const existed = Boolean(database.db().attempts[`${account.id}:${key}`]);
      const order = database.createOrder(account.id, input, key);
      if (
        database.db().control.scenario === "order-timeout" &&
        !existed &&
        !failures.has(`timeout:${order.id}`)
      ) {
        failures.add(`timeout:${order.id}`);
        await delay(6000);
      }
      return HttpResponse.json(database.publicOrder(order), {
        status: order.status === "pending" ? 202 : 200,
      });
    }),
  ),
  http.get(
    "*/api/profile",
    wrap((request) => HttpResponse.json(user(request).profile)),
  ),
  http.put(
    "*/api/profile",
    wrap(async (request) => {
      const account = user(request);
      const profile = parse(profileSchema, await request.json());
      if (database.db().control.scenario === "validation-error")
        database.fail(422, "VALIDATION_ERROR", "Revise os campos destacados.", {
          fields: {
            displayName: "Este nome não está disponível neste cenário.",
          },
        });
      return HttpResponse.json(database.saveProfile(account.id, profile));
    }),
  ),
  http.put(
    "*/api/profile/password",
    wrap(async (request) => {
      const account = user(request);
      const input = parse(
        z.object({
          currentPassword: z.string(),
          newPassword: z.string().min(6),
        }),
        await request.json(),
      );
      if (
        (await database.hashPassword(
          account.passwordSalt || account.profile.email,
          input.currentPassword,
        )) !== account.passwordHash
      )
        database.fail(
          422,
          "INVALID_PASSWORD",
          "A senha atual está incorreta.",
          { fields: { currentPassword: "A senha atual está incorreta." } },
        );
      account.passwordHash = await database.hashPassword(
        account.passwordSalt || account.profile.email,
        input.newPassword,
      );
      database.save();
      return new HttpResponse(null, { status: 204 });
    }),
  ),
  http.get(
    "*/api/wallets",
    wrap((request) => HttpResponse.json(user(request).wallets)),
  ),
  http.post(
    "*/api/wallets",
    wrap(async (request) =>
      HttpResponse.json(
        database.saveWallet(
          user(request).id,
          parse(walletSchema, await request.json()),
        ),
        { status: 201 },
      ),
    ),
  ),
  http.put(
    "*/api/wallets/:id",
    wrap(async (request, params) =>
      HttpResponse.json(
        database.saveWallet(
          user(request).id,
          parse(walletSchema, await request.json()),
          stringParam(params.id),
        ),
      ),
    ),
  ),
  http.post(
    "*/api/wallets/:id/connection",
    wrap(async (request, params) => {
      const account = user(request);
      const wallet = account.wallets.find((wallet) => wallet.id === params.id);
      if (!wallet)
        database.fail(404, "WALLET_NOT_FOUND", "Carteira não encontrada.");
      const input = parse(
        z.object({ outcome: z.enum(["connect", "refuse", "disconnect"]) }),
        await request.json(),
      );
      if (
        input.outcome === "refuse" ||
        (database.db().control.scenario === "wallet-refused" &&
          input.outcome === "connect")
      )
        database.fail(
          409,
          "CONNECTION_REFUSED",
          "A conexão foi recusada pela carteira. Escolha outra ou tente novamente.",
        );
      return HttpResponse.json({
        connected: input.outcome === "connect",
        wallet,
      });
    }),
  ),
  http.get(
    "*/api/__mock/control",
    wrap(() => HttpResponse.json(database.db().control)),
  ),
  http.post(
    "*/api/__mock/reset",
    wrap(async (request) => {
      const input = parse(
        z.object({ scenario: z.enum(scenarioNames).default("success") }),
        await request.json(),
      );
      failures.clear();
      return HttpResponse.json(database.reset(input.scenario));
    }),
  ),
  http.patch(
    "*/api/__mock/control",
    wrap(async (request) => {
      const input = parse(
        z.object({
          scenario: z.enum(scenarioNames).optional(),
          latency: z.number().min(0).max(10_000).optional(),
          paymentDelay: z.number().min(0).max(30_000).optional(),
          connected: z.boolean().optional(),
        }),
        await request.json(),
      );
      database.db().control = { ...database.db().control, ...input };
      if (input.scenario) failures.clear();
      database.save();
      if (typeof window !== "undefined")
        window.dispatchEvent(new Event("kurio:mock-control"));
      return HttpResponse.json(database.db().control);
    }),
  ),
  http.post(
    "*/api/__mock/events",
    wrap(async (request) => {
      const input = (await request.json()) as {
        type: string;
        id?: string;
        price?: string;
        available?: number;
        duplicate?: boolean;
        stale?: boolean;
      };
      if (input.type === "session.expired") {
        for (const session of Object.values(database.db().sessions))
          session.expires = 0;
        database.save();
      } else if (input.type === "nft.updated")
        database.updateNft(input.id || "emerald-ape", input, input);
      else if (input.type === "order.updated") {
        database.settleOrders();
        const order = database
          .db()
          .orders.find((order) => order.id === input.id);
        if (order) {
          const event = {
            id: crypto.randomUUID(),
            userId: order.userId,
            resourceId: order.id,
            version: input.stale ? order.version - 1 : order.version,
            payload: input.stale
              ? {
                  ...database.publicOrder(order),
                  status: "pending" as const,
                  version: order.version - 1,
                }
              : database.publicOrder(order),
          };
          emit({ type: "order.updated", data: event });
          if (input.duplicate) emit({ type: "order.updated", data: event });
        }
      }
      return HttpResponse.json({ ok: true });
    }),
  ),
];
