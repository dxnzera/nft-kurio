import { useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "../lib/router";
import { Eye, EyeOff } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { useStore } from "../lib/store";
import { useMediaQuery } from "../lib/use-media-query";
import { HomePage } from "./home";
import { errorBody } from "../api/client";
import { FieldError } from "../components/data-state";

export function PasswordInput({
  label,
  name,
  placeholder = "Senha",
  required = false,
  minLength,
  autoComplete,
  error,
}: {
  label: string;
  name: string;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  autoComplete?: string;
  error?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <div className="password-input">
        <Input
          name={name}
          type={visible ? "text" : "password"}
          aria-label={label}
          placeholder={placeholder}
          required={required}
          minLength={minLength}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${name}-error` : undefined}
        />
        <button
          type="button"
          aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <Eye size={18} /> : <EyeOff size={18} />}
        </button>
      </div>
      <FieldError id={`${name}-error`} message={error} />
    </>
  );
}

export function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const signup = location.pathname === "/cadastro";
  const [error, setError] = useState("");
  const [recovery, setRecovery] = useState(false);
  const mobile = useMediaQuery("(max-width: 767px)");
  const dialogRef = useRef<HTMLDivElement>(null);
  const { login, register, notify } = useStore();
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const redirect =
    new URLSearchParams(location.search).get("redirect") || "/";
  const returnTo =
    redirect.startsWith("/") && !redirect.startsWith("//")
      ? redirect
      : "/";
  const loginPath = `/entrar?redirect=${encodeURIComponent(returnTo)}`;
  const signupPath = `/cadastro?redirect=${encodeURIComponent(returnTo)}`;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setFields({});
    const data = new FormData(e.currentTarget);
    if (signup && data.get("password") !== data.get("confirm")) {
      setFields({ confirm: "As senhas precisam ser iguais." });
      return;
    }
    setBusy(true);
    try {
      if (signup)
        await register(
          String(data.get("username")),
          String(data.get("email")),
          String(data.get("password")),
        );
      else await login(String(data.get("email")), String(data.get("password")));
      void navigate(returnTo, { replace: true });
    } catch (error) {
      const problem = errorBody(error);
      setError(problem.message);
      setFields(problem.fields || {});
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-page">
      <div className="auth-background" aria-hidden="true">
        <HomePage />
      </div>
      <Dialog open onOpenChange={(open) => !open && navigate("/")}>
        <DialogContent
          className="auth-dialog"
          key={signup ? "signup" : "login"}
          ref={dialogRef}
          tabIndex={-1}
          onOpenAutoFocus={(event) => {
            if (mobile) {
              event.preventDefault();
              dialogRef.current?.focus({ preventScroll: true });
            }
          }}
        >
          <Link to="/" className="auth-wordmark">
            KURIO
          </Link>
          <div className="desktop-auth-tabs">
            <Link className={!signup ? "active" : ""} to={loginPath}>
              Entrar
            </Link>
            <span>|</span>
            <Link className={signup ? "active" : ""} to={signupPath}>
              Criar conta
            </Link>
          </div>
          <DialogTitle className="mobile-auth-title">
            {recovery
              ? "Recuperar acesso"
              : signup
                ? "Criar perfil de colecionador"
                : "Entrar"}
          </DialogTitle>
          <DialogDescription className="auth-description">
            {signup
              ? "Crie seu perfil de colecionador e conecte uma carteira quando quiser."
              : "Entre para gerenciar sua carteira, coleção e perfil de criador."}
          </DialogDescription>
          {recovery ? (
            <div className="recovery-form">
              <p>
                A recuperação por e-mail não faz parte desta demonstração. Use
                uma das contas de avaliação ou volte para entrar.
              </p>
              <Button onClick={() => setRecovery(false)}>
                Voltar para entrar
              </Button>
            </div>
          ) : (
            <>
              <form className="auth-form" onSubmit={submit}>
                {signup && (
                  <Input
                    required
                    name="username"
                    placeholder="Nome de usuário"
                    aria-label="Nome de usuário"
                    autoComplete="username"
                    minLength={3}
                    aria-invalid={Boolean(fields.username)}
                    aria-describedby={
                      fields.username ? "username-error" : undefined
                    }
                  />
                )}
                <FieldError id="username-error" message={fields.username} />
                <Input
                  required
                  type={signup ? "email" : "text"}
                  name="email"
                  placeholder={
                    signup ? "Digite seu e-mail" : "E-mail ou usuário"
                  }
                  aria-label={signup ? "E-mail" : "E-mail ou usuário"}
                  autoComplete={signup ? "email" : "username"}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  aria-invalid={Boolean(fields.email)}
                  aria-describedby={fields.email ? "email-error" : undefined}
                />
                <FieldError id="email-error" message={fields.email} />
                <PasswordInput
                  error={fields.password}
                  name="password"
                  label="Senha"
                  required
                  minLength={signup ? 6 : undefined}
                  autoComplete={signup ? "new-password" : "current-password"}
                />
                {signup && (
                  <PasswordInput
                    error={fields.confirm}
                    name="confirm"
                    label="Confirmar senha"
                    placeholder="Confirmar senha"
                    required
                    minLength={6}
                    autoComplete="new-password"
                  />
                )}
                {!signup && (
                  <button
                    className="text-button forgot-password"
                    type="button"
                    onClick={() => setRecovery(true)}
                  >
                    Esqueceu a senha?
                  </button>
                )}
                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}
                <Button
                  className="auth-submit"
                  type="submit"
                  disabled={busy}
                  aria-busy={busy}
                >
                  <span className="desktop-only">
                    {signup ? "Criar conta" : "Entrar"}
                  </span>
                  <span className="mobile-only">
                    {signup ? "Criar perfil" : "Entrar"}
                  </span>
                </Button>
              </form>
              <div className="auth-divider">
                <span>Ou continue com</span>
              </div>
              <div className="social-auth">
                <Button
                  variant="outline"
                  onClick={() =>
                    notify(
                      "O acesso com Google ainda não está conectado nesta prévia.",
                    )
                  }
                >
                  <span className="google-mark" aria-hidden="true">
                    G
                  </span>
                  Continuar com Google
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    notify(
                      "O acesso com Facebook ainda não está conectado nesta prévia.",
                    )
                  }
                >
                  <span className="facebook-mark" aria-hidden="true">
                    f
                  </span>
                  Continuar com Facebook
                </Button>
              </div>
              <p className="auth-local-note">
                Acesso de demonstração neste dispositivo.
              </p>
              <p className="auth-switch">
                {signup ? (
                  <>
                    Já tem uma conta? <Link to={loginPath}>Entre</Link>
                  </>
                ) : (
                  <>
                    Novo na Kurio? <Link to={signupPath}>Crie uma conta</Link>
                  </>
                )}
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
