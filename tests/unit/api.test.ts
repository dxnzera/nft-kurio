import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { setupServer } from "msw/node";
import { api, http, setSessionToken } from "../../src/api/client";
import { handlers } from "../../src/mocks/handlers";
import { db, reset } from "../../src/mocks/database";
import { eth } from "../../src/lib/money";
import { collectOwnedWorks } from "../../src/lib/collection";
const server = setupServer(...handlers);
beforeAll(() => {
  server.listen({ onUnhandledRequest: "error" });
  http.defaults.baseURL = "http://localhost/api";
});
afterAll(() => server.close());
beforeEach(() => {
  localStorage.clear();
  reset();
  db().control.latency = 0;
  db().control.paymentDelay = 0;
  setSessionToken(null);
});
async function login(identifier = "admin", password = "admin") {
  const result = await api.login(identifier, password);
  setSessionToken(result.token);
  return result;
}
async function input() {
  const cart = await api.quote();
  const wallets = await api.wallets();
  return {
    quoteId: cart.quote.id,
    fingerprint: cart.quote.fingerprint,
    walletId: wallets[0].id,
    provider: "MetaMask",
  };
}

describe("Contratos REST através do Axios e MSW", () => {
  it("combina filtros e paginação e entrega ETH como strings", async () => {
    const catalog = await api.nfts({
      category: "Arte digital",
      network: "Ethereum",
      sort: "low",
      limit: 3,
      page: 2,
    });
    expect(catalog.page).toBe(2);
    expect(catalog.items).toHaveLength(3);
    expect(
      catalog.items.every(
        (nft) =>
          nft.category === "Arte digital" &&
          nft.network === "Ethereum" &&
          typeof nft.price === "string",
      ),
    ).toBe(true);
  });
  it("rejeita autenticação inválida e recupera a sessão válida", async () => {
    await expect(api.login("admin", "errada")).rejects.toMatchObject({
      response: { status: 401 },
    });
    const result = await login();
    expect((await api.session())?.user.id).toBe(result.user.id);
  });
  it("cria conta e rejeita conflito de cadastro", async () => {
    const result = await api.register(
      "colecionador",
      "colecao@example.com",
      "Senha123!",
    );
    expect(result.user.profile.username).toBe("colecionador");
    await expect(
      api.register("outro", "colecao@example.com", "Senha123!"),
    ).rejects.toMatchObject({ response: { status: 409 } });
  });
  it("preserva o carrinho do visitante ao autenticar", async () => {
    const before = await api.cart();
    await login();
    expect(
      (await api.cart()).items.map((item) => [item.key, item.quantity]),
    ).toEqual(before.items.map((item) => [item.key, item.quantity]));
  });
  it("isola dados privados e impede consultar pedido de outro usuário", async () => {
    await api.cart();
    await login();
    await api.favorite("emerald-ape", true);
    const order = await api.createOrder(await input(), "isolated-order-key");
    await login("nova", "Kurio2026!");
    expect(await api.favorites()).toEqual([]);
    expect(await api.orders()).toEqual([]);
    await expect(api.order(order.id)).rejects.toMatchObject({
      response: { status: 403 },
    });
  });
  it("encerra e expira a sessão", async () => {
    await login();
    for (const session of Object.values(db().sessions)) session.expires = 0;
    expect(await api.session()).toBeNull();
    await login();
    await api.logout();
    expect(await api.session()).toBeNull();
  });
  it("valida dados do perfil e altera a senha sem armazená-la em claro", async () => {
    await login();
    await expect(
      api.saveProfile({
        displayName: "A",
        username: "admin",
        email: "invalido",
        walletName: "",
        ens: "",
      }),
    ).rejects.toMatchObject({ response: { status: 422 } });
    await expect(api.password("errada", "NovaSenha123")).rejects.toMatchObject({
      response: { status: 422 },
    });
    await api.password("admin", "NovaSenha123");
    await expect(api.login("admin", "admin")).rejects.toMatchObject({
      response: { status: 401 },
    });
    expect((await api.login("admin", "NovaSenha123")).user.id).toBe("admin");
    expect(localStorage.getItem("kurio.mock.database.v1")).not.toContain(
      "NovaSenha123",
    );
  });
  it("mantém a autenticação depois de alterar o e-mail", async () => {
    await login();
    const profile = await api.profile();
    await api.saveProfile({ ...profile, email: "novo@example.com" });
    expect((await api.login("novo@example.com", "admin")).user.id).toBe(
      "admin",
    );
  });
  it("cadastra e edita carteiras e simula recusa de conexão", async () => {
    await login();
    const primary = (await api.wallets())[0];
    const secondary = await api.saveWallet({
      ...primary,
      nickname: "Reserva",
      primary: false,
      address: "0x2222222222222222222222222222222222222222",
    });
    expect((await api.wallets()).length).toBe(2);
    await api.saveWallet({ ...secondary, nickname: "Segunda" }, secondary.id);
    expect((await api.wallets())[1].nickname).toBe("Segunda");
    await expect(api.connectWallet(primary.id, "refuse")).rejects.toMatchObject(
      { response: { status: 409 } },
    );
    expect((await api.connectWallet(primary.id, "connect")).connected).toBe(
      true,
    );
    expect((await api.connectWallet(primary.id, "disconnect")).connected).toBe(
      false,
    );
  });
});

describe("Cotação, precisão e consistência do pedido", () => {
  it("separa o mesmo NFT por edição e rejeita quantidades inválidas", async () => {
    await api.cart();
    await api.addItem("emerald-ape", "1/10", 2);
    const cart = await api.cart();
    expect(cart.items.filter((item) => item.id === "emerald-ape")).toHaveLength(
      2,
    );
    await expect(api.addItem("emerald-ape", "1/1", 2)).rejects.toMatchObject({
      response: { status: 409 },
    });
    await expect(api.addItem("emerald-ape", "1/50", 1.5)).rejects.toMatchObject(
      { response: { status: 422 } },
    );
  });
  it("aplica e remove cupom e trata código inválido e expirado", async () => {
    expect((await api.coupon("KURIO10")).quote.discount).not.toBe("0");
    expect((await api.coupon("")).quote.discount).toBe("0");
    await expect(api.coupon("INVALIDO")).rejects.toMatchObject({
      response: { data: { code: "COUPON_INVALID" } },
    });
    await expect(api.coupon("EXPIRADO")).rejects.toMatchObject({
      response: { data: { code: "COUPON_EXPIRED" } },
    });
  });
  it("preserva precisão de 18 casas decimais", async () => {
    db().catalog[0].price = "0.000000000000000001";
    const cart = await api.cart();
    const item = cart.items.find((item) => item.id === "emerald-ape")!;
    expect(item.lineTotal).toBe("0.000000000000000001");
    expect(cart.quote.total).toBe("6.966000000000000001");
    expect(eth(item.lineTotal)).toBe("0.000000000000000001 ETH");
  });
  it("recupera o mesmo pedido pela chave e rejeita conteúdo diferente", async () => {
    await api.cart();
    await login();
    const body = await input();
    const first = await api.createOrder(body, "same-order-attempt");
    const again = await api.createOrder(body, "same-order-attempt");
    expect(again.id).toBe(first.id);
    await expect(
      api.createOrder(
        { ...body, provider: "Coinbase Wallet" },
        "same-order-attempt",
      ),
    ).rejects.toMatchObject({ response: { status: 409 } });
    expect((await api.orders()).length).toBe(1);
  });
  it("exige reconfirmação quando a cotação muda", async () => {
    await api.cart();
    await login();
    const body = await input();
    await api.event({ type: "nft.updated", id: "emerald-ape", price: "2.19" });
    await expect(
      api.createOrder(body, "changed-price-attempt"),
    ).rejects.toMatchObject({
      response: { status: 409, data: { code: "QUOTE_CHANGED" } },
    });
    expect((await api.orders()).length).toBe(0);
  });
  it("mantém o recibo imutável mesmo depois de alterar o catálogo", async () => {
    await api.cart();
    await login();
    const order = await api.createOrder(await input(), "immutable-receipt");
    const confirmed = await api.order(order.id);
    expect(confirmed.status).toBe("confirmed");
    await api.event({ type: "nft.updated", id: "emerald-ape", price: "9.99" });
    expect((await api.order(order.id)).items[0].unitPrice).toBe("1.19");
    expect((await api.order(order.id)).total).toBe(confirmed.total);
    expect(collectOwnedWorks([confirmed]).length).toBe(4);
  });
  it("remove apenas as quantidades compradas e preserva itens adicionados depois", async () => {
    await api.cart();
    await login();
    db().control.paymentDelay = 10_000;
    const order = await api.createOrder(await input(), "partial-cart-removal");
    await api.addItem("emerald-ape", "1/50", 1);
    db().orders.find((item) => item.id === order.id)!.readyAt = 0;
    expect((await api.order(order.id)).status).toBe("confirmed");
    const cart = await api.cart();
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0].quantity).toBe(1);
  });
  it("preserva os itens quando o pagamento é recusado", async () => {
    await api.cart();
    await login();
    db().control.scenario = "payment-refused";
    const before = await api.cart();
    const order = await api.createOrder(
      await input(),
      "refused-payment-attempt",
    );
    expect((await api.order(order.id)).status).toBe("refused");
    expect((await api.cart()).items).toHaveLength(before.items.length);
    expect(collectOwnedWorks(await api.orders())).toHaveLength(0);
  });
});
