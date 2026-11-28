import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "../lib/router";
import {
  Check,
  ChevronLeft,
  Clock3,
  LoaderCircle,
  MailOpen,
  MoreVertical,
  ShoppingBag,
  Trash2,
  Wallet as WalletIcon,
  X,
  XCircle,
} from "lucide-react";
import { api, errorBody } from "../api/client";
import { useStore } from "../lib/store";
import { cn, eth, readStorage } from "../lib/utils";
import { useMediaQuery } from "../lib/use-media-query";
import { Button } from "../components/ui/button";
import { Input, Textarea } from "../components/ui/input";
import { Breadcrumb, Footer, MobileHeading } from "../components/layout";
import { CollectorFields, Field } from "../components/collector-fields";
import {
  CartSkeleton,
  ErrorState,
  FormSkeleton,
} from "../components/data-state";
import { Recommendations } from "./details";
import { QuantityControl } from "../components/quantity-control";
import { NotFoundPage } from "./not-found";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../components/ui/dialog";
import type { OrderInput } from "../api/contracts";

function PromoCode() {
  const { coupon, setCoupon, couponBusy, notify } = useStore();
  const [code, setCode] = useState(coupon);
  const [error, setError] = useState("");
  useEffect(() => setCode(coupon), [coupon]);
  async function apply(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await setCoupon(code);
      notify(code ? "Cupom aplicado." : "Cupom removido.");
    } catch (problem) {
      setError(errorBody(problem).message);
    }
  }
  return (
    <div className="promo-code">
      <h3>Código promocional</h3>
      <form onSubmit={(event) => void apply(event)}>
        <Input
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="Digite o código promocional..."
          aria-label="Código promocional"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "coupon-error" : undefined}
        />
        <Button type="submit" disabled={couponBusy}>
          {coupon ? (
            <>
              <Check size={15} />
              <span>Aplicado</span>
            </>
          ) : (
            "Aplicar"
          )}
        </Button>
      </form>
      {coupon && (
        <button
          className="text-button coupon-remove"
          disabled={couponBusy}
          onClick={async () => {
            try {
              await setCoupon("");
              setCode("");
              setError("");
              notify("Cupom removido.");
            } catch (problem) {
              setError(errorBody(problem).message);
            }
          }}
        >
          Remover cupom
        </button>
      )}
      {error && (
        <p id="coupon-error" className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
function Totals({ checkout = false }: { checkout?: boolean }) {
  const { subtotal, discount, fee, total } = useStore();
  return (
    <div className={cn("order-totals", checkout && "checkout-totals")}>
      <dl>
        <div>
          <dt>Subtotal</dt>
          <dd>{eth(subtotal)}</dd>
        </div>
        <div>
          <dt>Desconto do lançamento</dt>
          <dd>(-) {eth(discount, 2)}</dd>
        </div>
        <div>
          <dt>Taxa de rede</dt>
          <dd>
            {eth(fee, 3)}
            <small>Taxa estimada</small>
          </dd>
        </div>
        <div className="grand-total">
          <dt>Total</dt>
          <dd>{eth(total, 3)}</dd>
        </div>
      </dl>
    </div>
  );
}
export function CartPage() {
  const {
    cart,
    setQuantity,
    cartLoading,
    cartError,
    refetchCart,
    cartBusy,
    quote,
    cartRefreshing,
  } = useStore();
  return (
    <>
      <main className="site-width cart-page">
        <MobileHeading title="Carrinho de NFTs" />
        <Breadcrumb>Carrinho</Breadcrumb>
        {cartLoading ? (
          <CartSkeleton />
        ) : cartError ? (
          <ErrorState error={cartError} retry={() => void refetchCart()} />
        ) : cart.length ? (
          <>
            {cartRefreshing && (
              <p className="background-update" role="status">
                Atualizando cotação...
              </p>
            )}
            {Boolean(quote?.issues.length) && (
              <div className="quote-alert" role="alert">
                {quote?.issues.map((issue) => (
                  <p key={issue}>{issue}</p>
                ))}
              </div>
            )}
            <div className="cart-layout">
              <section className="cart-items" aria-label="NFTs no carrinho">
                <div className="cart-table-header">
                  <span>NFTs</span>
                  <span>Preço</span>
                  <span>Edições</span>
                  <span>Total</span>
                  <span />
                </div>
                {cart.map((item) => (
                  <article
                    className="cart-item"
                    key={item.key}
                    aria-label={`${item.nft.name}, edição ${item.edition}`}
                  >
                    <Link to={`/nft/${item.id}`} className="cart-item-art">
                      <img
                        src={item.nft.image}
                        alt={item.nft.name}
                        width="100"
                        height="100"
                      />
                    </Link>
                    <div className="cart-item-name">
                      <Link to={`/nft/${item.id}`}>
                        <h2>{item.nft.name}</h2>
                      </Link>
                      <p className="desktop-only">
                        ID do token: #{item.nft.token}
                      </p>
                      <p className="mobile-only">Edição: {item.edition}</p>
                      <strong className="mobile-only">
                        {eth(item.lineTotal)}
                      </strong>
                    </div>
                    <span className="cart-unit-price">
                      {eth(item.unitPrice)}
                    </span>
                    <QuantityControl
                      minimum={0}
                      quantity={item.quantity}
                      maximum={item.available}
                      disabled={cartBusy}
                      onChange={(quantity) =>
                        void setQuantity(item.key, quantity)
                      }
                      small
                    />
                    <strong className="cart-line-total">
                      {eth(item.lineTotal)}
                    </strong>
                    <button
                      className="remove-item"
                      disabled={cartBusy}
                      aria-label={`Remover ${item.nft.name} do carrinho`}
                      onClick={() => void setQuantity(item.key, 0)}
                    >
                      <Trash2 size={21} />
                    </button>
                  </article>
                ))}
              </section>
              <aside className="cart-summary">
                <h2>Resumo da carteira</h2>
                <PromoCode />
                <Totals />
                <Button className="checkout-button" asChild>
                  <Link to="/pagamento">Conectar e finalizar</Link>
                </Button>
                <Link to="/mercado" className="continue-shopping">
                  Continuar explorando
                </Link>
              </aside>
            </div>
            <div className="cart-recommendations">
              <Recommendations title="Colecionadores também viram" />
            </div>
          </>
        ) : (
          <div className="empty-state">
            <ShoppingBag size={42} />
            <h1>Seu carrinho está esperando por arte.</h1>
            <p>Explore a coleção e encontre algo que combine com você.</p>
            <Button asChild>
              <Link to="/mercado">Explorar NFTs</Link>
            </Button>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}

export function CheckoutPage() {
  const {
    user,
    cart,
    wallets,
    total,
    quote,
    completeOrder,
    purchaseBusy,
    setProfile,
    profile,
    cartLoading,
    cartError,
    refetchCart,
    walletsLoading,
    walletsError,
    refetchWallets,
    connection,
  } = useStore();
  const mobile = useMediaQuery("(max-width: 767px)");
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState(() =>
    readStorage<string>(`kurio.checkout-wallet:${user?.id}`, ""),
  );
  const [provider, setProvider] = useState("Coinbase Wallet");
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [accepted, setAccepted] = useState<string | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const recoveryStarted = useRef(false);
  const selected =
    wallets.find((wallet) => wallet.id === selectedId) ||
    wallets.find((wallet) => wallet.primary) ||
    wallets[0];
  const attempt = readStorage<{ key: string; input: OrderInput } | null>(
    `kurio.purchase:${user?.id}`,
    null,
  );
  const recoverOnMount = useRef(Boolean(attempt));
  useEffect(() => {
    if (quote && !accepted) setAccepted(quote.fingerprint);
  }, [quote, accepted]);
  useEffect(() => {
    if (selected)
      try {
        localStorage.setItem(
          `kurio.checkout-wallet:${user?.id}`,
          JSON.stringify(selected.id),
        );
      } catch {
        /* Preferences are optional. */
      }
  }, [selected, user?.id]);
  useEffect(() => {
    if (
      !recoverOnMount.current ||
      !attempt ||
      recoveryStarted.current ||
      !selected
    )
      return;
    recoveryStarted.current = true;
    void completeOrder({ walletId: selected.id, provider }, accepted || "")
      .then((result) => {
        if (result?.order)
          void navigate(`/pedido/${result.order.id}`, { replace: true });
      })
      .catch((problem) => {
        setError(errorBody(problem).message);
        setUncertain(true);
      });
  }, [attempt, selected, completeOrder, navigate, provider, accepted]);
  const needsReview = Boolean(
    !attempt && accepted && quote && accepted !== quote.fingerprint,
  );
  async function connect(outcome: "connect" | "disconnect") {
    if (!selected) return;
    setError("");
    setConnecting(true);
    try {
      const result = await api.connectWallet(selected.id, outcome);
      setConnected(result.connected);
    } catch (problem) {
      setError(errorBody(problem).message);
      setConnected(false);
    } finally {
      setConnecting(false);
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (purchaseBusy) return;
    setError("");
    setFields({});
    if (!selected) {
      setError("Cadastre uma carteira para continuar.");
      return;
    }
    if (!attempt && !connected) {
      setError("Conecte uma carteira para confirmar a compra.");
      return;
    }
    if (needsReview) {
      setError("Revise e aceite os novos valores antes de continuar.");
      return;
    }
    const data = new FormData(event.currentTarget);
    try {
      if (!mobile && !attempt)
        await setProfile({
          ...profile,
          displayName: String(data.get("displayName")),
          username: String(data.get("nickname")),
          email: String(data.get("email")),
          ens: String(data.get("ens") || profile.ens),
        });
      const result = await completeOrder(
        {
          walletId: selected.id,
          provider,
          note: String(data.get("note") || ""),
        },
        accepted || "",
      );
      if (result?.order) void navigate(`/pedido/${result.order.id}`);
      else if (result?.review)
        setError("A cotação mudou. Revise os valores e confirme novamente.");
    } catch (problem) {
      const body = errorBody(problem);
      setError(body.message);
      setFields(body.fields || {});
      setUncertain(Boolean(readStorage(`kurio.purchase:${user?.id}`, null)));
    }
  }
  if (cartLoading || walletsLoading)
    return (
      <main className="site-width checkout-page">
        <MobileHeading title="Pagamento com carteira" back="/carrinho" />
        <FormSkeleton />
      </main>
    );
  if (cartError || walletsError)
    return (
      <main className="site-width">
        <ErrorState
          error={cartError || walletsError}
          retry={() => {
            void refetchCart();
            void refetchWallets();
          }}
        />
      </main>
    );
  if (!cart.length && !attempt && !uncertain && !purchaseBusy)
    return (
      <main className="site-width empty-state">
        <ShoppingBag size={40} />
        <h1>Adicione uma obra para continuar.</h1>
        <Button asChild>
          <Link to="/mercado">Explorar NFTs</Link>
        </Button>
      </main>
    );
  if (!wallets.length)
    return (
      <main className="site-width empty-state">
        <WalletIcon size={40} />
        <h1>Adicione uma carteira para continuar.</h1>
        <p>
          Suas carteiras cadastradas ficam disponíveis aqui para o pagamento.
        </p>
        <Button asChild>
          <Link to="/carteiras">Cadastrar carteira</Link>
        </Button>
        <Link to="/carrinho" className="text-button">
          Voltar ao carrinho
        </Link>
      </main>
    );
  return (
    <>
      <main className="site-width checkout-page">
        <MobileHeading title="Pagamento com carteira" back="/carrinho" />
        <Breadcrumb>Pagamento</Breadcrumb>
        <form
          onSubmit={(event) => void submit(event)}
          className="checkout-layout"
        >
          {!mobile && (
            <section className="checkout-profile">
              <h1>Perfil do colecionador</h1>
              <CollectorFields
                key={selected?.id}
                initialWallet={selected}
                errors={fields}
                readOnlyWallet
              />
              <Field
                label="Observação do colecionador (opcional)"
                className="collector-note checkout-note"
              >
                <Textarea name="note" rows={5} />
              </Field>
              <Link
                to="/carteiras"
                className="text-button checkout-edit-wallet"
              >
                Editar carteiras cadastradas
              </Link>
            </section>
          )}
          <section
            className={cn(
              mobile ? "mobile-connected-wallets" : "desktop-connected-wallets",
            )}
          >
            <div className="section-label">
              <h2>{connected ? "Carteira conectada" : "Suas carteiras"}</h2>
              <Link to="/carteiras">Trocar carteira</Link>
            </div>
            {wallets.map((wallet) => (
              <label
                className={cn(
                  "connected-wallet",
                  selected?.id === wallet.id && "selected",
                )}
                key={wallet.id}
              >
                <input
                  type="radio"
                  name="connectedWallet"
                  value={wallet.id}
                  checked={selected?.id === wallet.id}
                  onChange={() => {
                    setSelectedId(wallet.id);
                    setConnected(false);
                    setError("");
                  }}
                />
                <span>
                  <strong>{wallet.nickname}</strong>
                  <span className="wallet-address">
                    {wallet.ens ? `${wallet.ens}.eth` : wallet.address}
                  </span>
                  <span>Rede {wallet.network}</span>
                </span>
                <Link
                  to="/carteiras"
                  aria-label={`Editar carteira ${wallet.nickname}`}
                >
                  <MoreVertical size={19} />
                </Link>
              </label>
            ))}
          </section>
          <aside className="checkout-order">
            <div className="desktop-order-items">
              <h2>Seus NFTs</h2>
              <div className="order-table-heading">
                <span>NFTs</span>
                <span>Subtotal</span>
              </div>
              {cart.map((item) => (
                <div className="mini-order-item" key={item.key}>
                  <img src={item.nft.image} alt={item.nft.name} />
                  <div>
                    <strong>{item.nft.name}</strong>
                    <small>ID do token: #{item.nft.token}</small>
                  </div>
                  <span className="muted">(x {item.quantity})</span>
                  <strong className="accent">{eth(item.lineTotal)}</strong>
                </div>
              ))}
              <Link to="/carrinho" className="promo-toggle">
                Tem um código promocional? Aplique no carrinho
              </Link>
              <Totals checkout />
            </div>
            <label className="desktop-wallet-select">
              Carteira cadastrada
              <select
                aria-label="Carteira cadastrada"
                value={selected?.id || ""}
                onChange={(event) => {
                  setSelectedId(event.target.value);
                  setConnected(false);
                }}
              >
                {wallets.map((wallet) => (
                  <option key={wallet.id} value={wallet.id}>
                    {wallet.nickname} · {wallet.network}
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="provider-selection">
              <legend>Carteira e rede</legend>
              {["WalletConnect", "MetaMask", "Coinbase Wallet"].map(
                (name, i) => (
                  <label
                    className={cn(
                      "provider-option",
                      provider === name && "selected",
                    )}
                    key={name}
                  >
                    <span className="provider-icon">
                      {i === 2 ? <WalletIcon size={22} /> : name[0]}
                    </span>
                    <span>{name}</span>
                    <input
                      type="radio"
                      name="provider"
                      value={name}
                      checked={provider === name}
                      onChange={() => {
                        setProvider(name);
                        setConnected(false);
                      }}
                    />
                  </label>
                ),
              )}
            </fieldset>
            <div className="wallet-connection">
              <span role="status">
                {connecting
                  ? "Conectando..."
                  : connected
                    ? "Carteira conectada"
                    : "Carteira desconectada"}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={connecting || purchaseBusy}
                onClick={() =>
                  void connect(connected ? "disconnect" : "connect")
                }
              >
                {connecting ? (
                  <LoaderCircle className="spin" size={15} />
                ) : null}
                {connected ? "Desconectar" : "Conectar carteira"}
              </Button>
            </div>
            <p className="mobile-checkout-total">
              Total: <strong>{eth(total, 3)}</strong>
            </p>
            {needsReview && (
              <div className="quote-alert" role="alert">
                <p>
                  O preço ou a disponibilidade mudou. Confira a nova cotação
                  antes de confirmar.
                </p>
                {!quote?.issues.length && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setAccepted(quote!.fingerprint);
                      setError("");
                    }}
                  >
                    Aceitar novos valores
                  </Button>
                )}
              </div>
            )}
            {Boolean(quote?.issues.length) && (
              <div className="quote-alert" role="alert">
                {quote?.issues.map((issue) => (
                  <p key={issue}>{issue}</p>
                ))}
                <Link to="/carrinho">Revisar carrinho</Link>
              </div>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            {connection === "disconnected" && (
              <p className="connection-notice" role="status">
                Conexão em tempo real interrompida. Os dados serão reconciliados
                ao reconectar.
              </p>
            )}
            <div className="checkout-submit">
              <p className="demo-note">
                Pagamento simulado. Nenhuma transação será enviada à blockchain.
              </p>
              <Button
                type="submit"
                disabled={
                  purchaseBusy ||
                  connecting ||
                  (!attempt &&
                    (!connected ||
                      needsReview ||
                      Boolean(quote?.issues.length)))
                }
                aria-busy={purchaseBusy}
              >
                {purchaseBusy ? (
                  <>
                    <LoaderCircle size={16} className="spin" />
                    Enviando pedido...
                  </>
                ) : attempt || uncertain ? (
                  "Recuperar pedido"
                ) : (
                  "Confirmar compra"
                )}
              </Button>
            </div>
          </aside>
        </form>
      </main>
      <Footer />
    </>
  );
}

export function ConfirmationPage() {
  const { id } = useParams();
  const { user, connection, notify } = useStore();
  const client = useQueryClient();
  const [explorer, setExplorer] = useState(false);
  useEffect(() => {
    notify("");
  }, [id, notify]);
  const query = useQuery({
    queryKey: ["private", user?.id, "order", id],
    queryFn: ({ signal }) => api.order(id || "", signal),
    enabled: Boolean(user && id),
    refetchInterval: (query) =>
      query.state.data?.status === "pending" ? 1200 : false,
  });
  const order = query.data;
  useEffect(() => {
    if (!user || !order || order.status === "pending") return;
    void client.invalidateQueries({ queryKey: ["private", user.id, "orders"] });
    void client.invalidateQueries({ queryKey: ["cart", user.id] });
  }, [client, user?.id, order?.id, order?.status]);
  if (query.isPending)
    return (
      <main className="site-width confirmation-loading">
        <FormSkeleton />
      </main>
    );
  if (query.isError)
    return errorBody(query.error).code === "ORDER_NOT_FOUND" ? (
      <NotFoundPage />
    ) : (
      <main className="site-width">
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      </main>
    );
  if (!order) return <NotFoundPage />;
  if (order.status !== "confirmed")
    return (
      <main className="confirmation-page">
        <section className="confirmation-card order-progress">
          <div className="order-progress-icon">
            {order.status === "pending" ? (
              <Clock3 size={56} />
            ) : (
              <XCircle size={56} />
            )}
          </div>
          <h1>
            {order.status === "pending"
              ? "Pedido em processamento"
              : "Pagamento recusado"}
          </h1>
          <p role="status">
            {order.status === "pending"
              ? "Aguardando a confirmação do pagamento. Você pode voltar a este pedido ou atualizar a página sem criar outra compra."
              : order.refusalReason}
          </p>
          <dl>
            <div>
              <dt>Pedido</dt>
              <dd>{order.id.slice(0, 8)}</dd>
            </div>
            <div>
              <dt>Total</dt>
              <dd>{eth(order.total, 3)}</dd>
            </div>
          </dl>
          {connection === "disconnected" && (
            <p role="status">
              Conexão interrompida. Vamos recuperar o estado ao reconectar.
            </p>
          )}
          {order.status === "pending" ? (
            <Button variant="outline" onClick={() => void query.refetch()}>
              Atualizar estado
            </Button>
          ) : (
            <Button asChild>
              <Link to="/carrinho">Voltar ao carrinho</Link>
            </Button>
          )}
          <Link to="/perfil/atividade" className="text-button">
            Ver meus pedidos
          </Link>
        </section>
      </main>
    );
  return (
    <main className="confirmation-page">
      <section className="confirmation-card">
        <Link
          to="/"
          className="confirmation-close"
          aria-label="Fechar confirmação"
        >
          <X size={19} />
        </Link>
        <div className="confirmation-heading">
          <div className="thank-you-icon">
            <MailOpen size={76} strokeWidth={1.3} />
            <span>
              THANK
              <br />
              YOU
            </span>
          </div>
          <h1 aria-live="polite">Seu pedido foi confirmado</h1>
        </div>
        <dl className="transaction-summary">
          <div>
            <dt>ID da transação</dt>
            <dd>
              {order.transactionId.slice(0, 7)}…{order.transactionId.slice(-4)}
            </dd>
          </div>
          <div>
            <dt>Data</dt>
            <dd>{new Date(order.date).toLocaleDateString("pt-BR")}</dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd>{eth(order.total, 3)}</dd>
          </div>
          <div>
            <dt>Carteira</dt>
            <dd>{order.wallet}</dd>
          </div>
        </dl>
        <div className="confirmation-details">
          <h2>Detalhes da transação</h2>
          <div className="confirmation-table-heading">
            <span>NFTs</span>
            <span>Edições</span>
            <span>Subtotal</span>
          </div>
          <div
            className="confirmation-items"
            role="region"
            aria-label="Itens do pedido"
            tabIndex={0}
          >
            {order.items.map((item) => (
              <div className="confirmed-item" key={item.key}>
                <img src={item.nft.image} alt={item.nft.name} />
                <div>
                  <strong>{item.nft.name}</strong>
                  <small>ID do token: #{item.nft.token}</small>
                </div>
                <span>(x {item.quantity})</span>
                <strong className="accent">{eth(item.lineTotal)}</strong>
              </div>
            ))}
          </div>
          <dl className="confirmation-totals">
            {order.discount !== "0" && (
              <div>
                <dt>Desconto</dt>
                <dd>-{eth(order.discount, 3)}</dd>
              </div>
            )}
            <div>
              <dt>Taxa de rede</dt>
              <dd>{eth(order.fee, 3)}</dd>
            </div>
            <div>
              <dt>Total</dt>
              <dd>{eth(order.total, 3)}</dd>
            </div>
          </dl>
          <p>Compra simulada. Nenhum pagamento real foi realizado.</p>
          <div className="confirmation-actions">
            <Button onClick={() => setExplorer(true)}>
              Ver transação simulada
            </Button>
            <Button asChild variant="outline">
              <Link to="/perfil/colecao">Ver minha coleção</Link>
            </Button>
          </div>
          <Link to="/mercado" className="confirmation-return">
            <ChevronLeft size={14} />
            Continuar explorando
          </Link>
        </div>
      </section>
      <Dialog open={explorer} onOpenChange={setExplorer}>
        <DialogContent>
          <DialogTitle>Explorador de transações</DialogTitle>
          <DialogDescription>
            Referência simulada desta compra. Nenhuma transação foi enviada a
            uma rede pública.
          </DialogDescription>
          <dl className="explorer-details">
            <dt>Transação</dt>
            <dd>{order.transactionId}</dd>
            <dt>Rede</dt>
            <dd>{order.network}</dd>
            <dt>Endereço</dt>
            <dd>{order.address}</dd>
            <dt>Estado</dt>
            <dd>Confirmada</dd>
            <dt>Total</dt>
            <dd>{eth(order.total, 3)}</dd>
          </dl>
        </DialogContent>
      </Dialog>
    </main>
  );
}
