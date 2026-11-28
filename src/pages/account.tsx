import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { Link, useLocation, useParams } from "../lib/router";
import {
  Activity,
  ArrowDownToLine,
  BadgePercent,
  UserRound,
} from "lucide-react";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import {
  CollectorFields,
  EnsField,
  Field,
} from "../components/collector-fields";
import { ErrorState, FieldError, FormSkeleton } from "../components/data-state";
import { PasswordInput } from "./auth";
import { useStore } from "../lib/store";
import { errorBody } from "../api/client";
import { profileSchema, validationFields } from "../lib/validation";
import { eth } from "../lib/utils";
import type { WalletInput } from "../api/contracts";

export function AccountPage() {
  const { pathname } = useLocation();
  const { section } = useParams();
  const walletPage = pathname === "/carteiras";
  const {
    profile,
    setProfile,
    profileLoading,
    profileError,
    refetchProfile,
    profileBusy,
    savePassword,
    wallets,
    saveWallet,
    walletsLoading,
    walletsError,
    refetchWallets,
    walletBusy,
    orders,
    ordersLoading,
    ordersError,
    refetchOrders,
    notify,
  } = useStore();
  const [avatar, setAvatar] = useState(profile.avatar);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [secondaryOpen, setSecondaryOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const main = wallets.find((wallet) => wallet.primary);
  const secondary = wallets.find((wallet) => !wallet.primary);
  useEffect(() => {
    setAvatar(profile.avatar);
  }, [profile.avatar]);
  useEffect(() => {
    setFields({});
    setError("");
  }, [pathname]);
  const invalid = (name: string) => ({
    "aria-invalid": Boolean(fields[name]),
    "aria-describedby": fields[name] ? `${name}-error` : undefined,
  });
  async function avatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 2_000_000) {
      setError("Escolha uma imagem de até 2 MB.");
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = 128;
      canvas.height = 128;
      const context = canvas.getContext("2d")!;
      const size = Math.min(bitmap.width, bitmap.height);
      context.drawImage(
        bitmap,
        (bitmap.width - size) / 2,
        (bitmap.height - size) / 2,
        size,
        size,
        0,
        0,
        128,
        128,
      );
      setAvatar(canvas.toDataURL("image/webp", 0.85));
      bitmap.close();
    } catch {
      setError("Não foi possível abrir esta imagem. Escolha outro arquivo.");
    }
  }
  async function saveAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setFields({});
    setError("");
    const parsed = profileSchema.safeParse({
      displayName: String(data.get("displayName")),
      username: String(data.get("username")),
      email: String(data.get("email")),
      walletName: String(data.get("walletName")),
      ens: String(data.get("ens")),
      avatar,
    });
    if (!parsed.success) {
      setFields(validationFields(parsed.error));
      setError("Revise os campos destacados.");
      return;
    }
    if (data.get("newPassword") !== data.get("confirmPassword")) {
      setFields({ confirmPassword: "As senhas precisam ser iguais." });
      return;
    }
    if (data.get("newPassword") && !data.get("currentPassword")) {
      setFields({ currentPassword: "Informe sua senha atual." });
      return;
    }
    setSaving(true);
    let saved = false;
    try {
      await setProfile(parsed.data);
      saved = true;
      if (data.get("newPassword"))
        await savePassword(
          String(data.get("currentPassword")),
          String(data.get("newPassword")),
        );
      notify("Perfil salvo com sucesso.");
      for (const name of [
        "currentPassword",
        "newPassword",
        "confirmPassword",
      ]) {
        const input = form.elements.namedItem(name) as HTMLInputElement | null;
        if (input) input.value = "";
      }
    } catch (problem) {
      const body = errorBody(problem);
      setError((saved ? "Dados do perfil salvos. " : "") + body.message);
      setFields(body.fields || {});
    } finally {
      setSaving(false);
    }
  }
  async function submitWallet(
    event: FormEvent<HTMLFormElement>,
    primary: boolean,
  ) {
    event.preventDefault();
    if (walletBusy) return;
    const data = new FormData(event.currentTarget);
    setError("");
    setFields({});
    const input: WalletInput = {
      name: String(data.get("displayName")),
      nickname: String(data.get("nickname")),
      network: String(data.get("network")) as WalletInput["network"],
      address: String(data.get("address")),
      type: String(data.get("type")),
      email: String(data.get("email")),
      profileName: String(data.get("profileName")),
      ens: String(data.get("ens")),
      referral: String(data.get("referral")),
      primary,
    };
    try {
      await saveWallet(input, primary ? main?.id : secondary?.id);
      notify(
        primary ? "Carteira principal salva." : "Carteira secundária salva.",
      );
      if (!primary) setSecondaryOpen(false);
    } catch (problem) {
      const body = errorBody(problem);
      setError(body.message);
      setFields({ ...body.fields, displayName: body.fields?.name || "" });
    }
  }
  if (walletPage) {
    if (walletsLoading) return <FormSkeleton />;
    if (walletsError)
      return (
        <ErrorState error={walletsError} retry={() => void refetchWallets()} />
      );
    return (
      <>
        <div className="wallet-heading">
          <h1>Carteira principal</h1>
          <button
            className="text-button"
            onClick={() => formRef.current?.querySelector("input")?.focus()}
          >
            {main ? "Editar" : "Adicionar"}
          </button>
        </div>
        <p className="account-intro">
          Estas carteiras ficam disponíveis no pagamento e para receber NFTs
          comprados.
        </p>
        <form
          ref={formRef}
          onSubmit={(event) => void submitWallet(event, true)}
          className="wallet-form"
          key={main?.id || "new-main"}
        >
          <CollectorFields wallet initialWallet={main} errors={fields} />
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" disabled={walletBusy}>
            Salvar carteira
          </Button>
        </form>
        <div className="secondary-heading">
          <h2>Carteira secundária</h2>
          <button
            className="text-button"
            onClick={() => {
              setSecondaryOpen(!secondaryOpen);
              setError("");
              setFields({});
            }}
          >
            {secondary ? "Editar" : "Adicionar"}
          </button>
        </div>
        {secondaryOpen ? (
          <form
            className="secondary-wallet-form"
            onSubmit={(event) => void submitWallet(event, false)}
          >
            <CollectorFields
              wallet
              secondary
              initialWallet={secondary}
              errors={fields}
            />
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <Button disabled={walletBusy} type="submit">
              Salvar secundária
            </Button>
          </form>
        ) : (
          <p className="muted">
            {secondary
              ? `${secondary.nickname} · ${secondary.address}`
              : "Você ainda não adicionou uma carteira secundária."}
          </p>
        )}
      </>
    );
  }
  if (!section) {
    if (profileLoading) return <FormSkeleton />;
    if (profileError)
      return (
        <ErrorState error={profileError} retry={() => void refetchProfile()} />
      );
    return (
      <>
        <h1>Perfil do colecionador</h1>
        <form
          className="profile-form"
          onSubmit={(event) => void saveAccount(event)}
        >
          <div className="profile-fields">
            <Field label="Nome de exibição" required>
              <Input
                name="displayName"
                required
                defaultValue={profile.displayName}
                autoComplete="name"
                {...invalid("displayName")}
              />
              <FieldError id="displayName-error" message={fields.displayName} />
            </Field>
            <Field label="Nome de usuário" required>
              <Input
                name="username"
                required
                minLength={3}
                defaultValue={profile.username}
                autoComplete="username"
                {...invalid("username")}
              />
              <FieldError id="username-error" message={fields.username} />
            </Field>
            <Field label="E-mail" required>
              <Input
                type="email"
                name="email"
                required
                defaultValue={profile.email}
                autoComplete="email"
                {...invalid("email")}
              />
              <FieldError id="email-error" message={fields.email} />
            </Field>
            <Field label="Nome ENS">
              <EnsField value={profile.ens} />
            </Field>
            <Field label="Apelido da carteira">
              <Input name="walletName" defaultValue={profile.walletName} />
            </Field>
            <div className="avatar-field">
              <span>Avatar</span>
              <div>
                <span className="avatar-preview">
                  {avatar ? (
                    <img src={avatar} alt="Seu avatar" />
                  ) : (
                    <UserRound size={22} />
                  )}
                </span>
                <input
                  className="sr-only"
                  type="file"
                  accept="image/*"
                  ref={fileRef}
                  onChange={(event) => void avatarChange(event)}
                  aria-label="Selecionar avatar"
                />
                <Button type="button" onClick={() => fileRef.current?.click()}>
                  Alterar
                </Button>
                <button type="button" onClick={() => setAvatar(undefined)}>
                  Remover
                </button>
              </div>
            </div>
          </div>
          <div className="password-fields">
            <h2>Alterar senha</h2>
            <Field label="Senha atual">
              <PasswordInput
                name="currentPassword"
                label="Senha atual"
                placeholder=""
                autoComplete="current-password"
                error={fields.currentPassword}
              />
            </Field>
            <Field label="Nova senha">
              <PasswordInput
                name="newPassword"
                label="Nova senha"
                placeholder=""
                minLength={6}
                autoComplete="new-password"
                error={fields.newPassword}
              />
            </Field>
            <Field label="Confirmar nova senha">
              <PasswordInput
                name="confirmPassword"
                label="Confirmar nova senha"
                placeholder=""
                minLength={6}
                autoComplete="new-password"
                error={fields.confirmPassword}
              />
            </Field>
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <Button
            type="submit"
            disabled={saving || profileBusy}
            aria-busy={saving}
          >
            Salvar
          </Button>
        </form>
      </>
    );
  }
  if (section === "atividade") {
    if (ordersLoading) return <FormSkeleton />;
    if (ordersError)
      return (
        <ErrorState error={ordersError} retry={() => void refetchOrders()} />
      );
    return (
      <>
        <h1>Atividade</h1>
        {orders.length ? (
          <div className="activity-list">
            {orders.map((order) => (
              <Link to={`/pedido/${order.id}`} key={order.id}>
                <span>
                  <strong>
                    {order.status === "pending"
                      ? "Pedido em processamento"
                      : order.status === "confirmed"
                        ? "Pedido confirmado"
                        : "Pagamento recusado"}
                  </strong>
                  <small>
                    {new Date(order.date).toLocaleDateString("pt-BR")}
                  </small>
                </span>
                <strong className="accent">{eth(order.total, 3)}</strong>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Activity />
            <h2>Seu histórico começa com a primeira obra.</h2>
            <Button asChild>
              <Link to="/mercado">Explorar NFTs</Link>
            </Button>
          </div>
        )}
      </>
    );
  }
  if (section === "suporte")
    return (
      <>
        <h1>Como podemos ajudar?</h1>
        <div className="support-content">
          <h2>Perfil e carteiras</h2>
          <p>Gerencie seus dados e carteiras no menu do perfil.</p>
          <h2>Compras e pedidos</h2>
          <p>
            Consulte em Atividade os pedidos pendentes, confirmados e recusados.
            Os pagamentos desta demonstração são simulados.
          </p>
          <Button asChild>
            <a href="mailto:contato@email.com">Falar com o suporte</a>
          </Button>
        </div>
      </>
    );
  return (
    <>
      <h1>{section === "ofertas" ? "Ofertas" : "Arquivos baixados"}</h1>
      <div className="empty-state">
        {section === "ofertas" ? <BadgePercent /> : <ArrowDownToLine />}
        <h2>
          {section === "ofertas"
            ? "Você ainda não tem ofertas."
            : "Nenhum arquivo disponível."}
        </h2>
        <p>Esta ação auxiliar não está disponível nesta demonstração.</p>
        <Button asChild variant="outline">
          <Link to="/mercado">Explorar coleções</Link>
        </Button>
      </div>
    </>
  );
}
