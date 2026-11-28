import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "../lib/router";
import {
  ArrowLeft,
  Check,
  Heart,
  Home,
  LogIn,
  ScanLine,
  Search,
  ShoppingCart,
  UserRound,
  Instagram,
  Facebook,
  Linkedin,
  Youtube,
  Twitter,
  ShieldCheck,
  Palette,
  CalendarClock,
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "./ui/dialog";
import { useStore } from "../lib/store";
import { cn, readStorage, writeStorage } from "../lib/utils";
import { CartPreview } from "./cart-preview";
import {
  isProfilePath,
  rememberedAccountPath,
} from "../lib/account-navigation";

export function Header() {
  const { cart, signedIn } = useStore();
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [query, setQuery] = useState("");
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const navigate = useNavigate();
  const location = useLocation();
  const { pathname } = location;
  const marketActive =
    ["/mercado", "/carrinho", "/pagamento"].includes(pathname) ||
    pathname.startsWith("/nft/");
  function search(event: FormEvent) {
    event.preventDefault();
    setSearchOpen(false);
    const params = new URLSearchParams(
      ["/", "/mercado"].includes(pathname) ? location.search : "",
    );
    if (query) params.set("q", query);
    else params.delete("q");
    params.delete("pagina");
    void navigate(
      `${["/", "/mercado"].includes(pathname) ? pathname : "/mercado"}?${params}`,
    );
  }
  return (
    <>
      <header className="desktop-header site-width">
        <Link to="/" className="wordmark" aria-label="Kurio, início">
          KURIO
        </Link>
        <nav aria-label="Navegação principal">
          <Link
            to="/"
            className={
              !marketActive &&
              pathname !== "/criadores" &&
              location.hash !== "#diario"
                ? "active"
                : undefined
            }
          >
            Início
          </Link>
          <Link to="/mercado" className={marketActive ? "active" : undefined}>
            Mercado
          </Link>
          <NavLink to="/criadores">Criadores</NavLink>
          <Link
            to="/#diario"
            className={
              pathname === "/" && location.hash === "#diario"
                ? "active"
                : undefined
            }
          >
            Aprenda
          </Link>
        </nav>
        <div className="header-actions">
          <button
            className="icon-button"
            aria-label="Buscar NFTs"
            onClick={() => setSearchOpen(true)}
          >
            <Search />
          </button>
          <button
            className="icon-button cart-link"
            aria-label={`Carrinho, ${itemCount} ${itemCount === 1 ? "item" : "itens"}`}
            aria-haspopup="dialog"
            aria-expanded={cartOpen}
            aria-controls={cartOpen ? "cart-preview" : undefined}
            onClick={() => setCartOpen(true)}
          >
            <ShoppingCart />
            <span>{itemCount}</span>
          </button>
          <Button size="sm" asChild>
            <Link to={signedIn ? "/perfil" : "/entrar"}>
              {signedIn ? <UserRound size={18} /> : <LogIn size={18} />}
              {signedIn ? "Meu perfil" : "Entrar"}
            </Link>
          </Button>
        </div>
      </header>
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent>
          <DialogTitle>Encontre sua próxima coleção</DialogTitle>
          <DialogDescription className="muted">
            Busque pelo nome de um NFT.
          </DialogDescription>
          <form onSubmit={search} className="search-form">
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Explorar coleções"
              aria-label="Buscar pelo nome"
            />
            <Button type="submit">
              <Search size={18} />
              Buscar
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <CartPreview open={cartOpen} onOpenChange={setCartOpen} />
    </>
  );
}

export function BottomNav() {
  const { signedIn, accountNavigation } = useStore();
  const { pathname } = useLocation();
  return (
    <nav className="bottom-nav" aria-label="Navegação mobile">
      <NavLink to="/" end aria-label="Início">
        <Home size={21} />
      </NavLink>
      <NavLink to="/favoritos" aria-label="Favoritos">
        <Heart size={21} />
      </NavLink>
      <NavLink
        to="/mercado"
        className="scan-link"
        aria-label="Explorar mercado"
      >
        <ScanLine size={29} />
      </NavLink>
      <NavLink to="/carrinho" aria-label="Carrinho">
        <ShoppingCart size={21} />
      </NavLink>
      <Link
        to={
          signedIn
            ? rememberedAccountPath(accountNavigation.lastPath)
            : "/entrar"
        }
        aria-label="Meu perfil"
        className={isProfilePath(pathname) ? "active" : undefined}
        aria-current={isProfilePath(pathname) ? "page" : undefined}
      >
        <UserRound size={21} />
      </Link>
    </nav>
  );
}

export function MobileHeading({
  title,
  action,
  back = "/",
}: {
  title: string;
  action?: ReactNode;
  back?: string;
}) {
  return (
    <div className="mobile-heading">
      <Link className="round-icon" to={back} aria-label="Voltar">
        <ArrowLeft size={19} />
      </Link>
      <h1>{title}</h1>
      {action}
    </div>
  );
}

export function Breadcrumb({ children }: { children: ReactNode }) {
  return (
    <nav className="breadcrumb" aria-label="Localização">
      <Link to="/">Início</Link>
      <span>/</span>
      <Link to="/mercado">Mercado</Link>
      {children && (
        <>
          <span>/</span>
          <span aria-current="page">{children}</span>
        </>
      )}
    </nav>
  );
}

export function Footer() {
  const { notify } = useStore();
  const [subscribed, setSubscribed] = useState(() =>
    Boolean(readStorage("kurio.newsletter", "")),
  );
  function subscribe(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    writeStorage(
      "kurio.newsletter",
      String(new FormData(e.currentTarget).get("email")),
    );
    setSubscribed(true);
    notify("Interesse registrado neste dispositivo.");
  }
  return (
    <footer className="site-footer site-width" id="ajuda">
      <div className="footer-features">
        {[
          {
            Icon: ShieldCheck,
            title: "Segurança da carteira",
            text: "Proteja sua carteira e colecione arte digital verificada com confiança.",
          },
          {
            Icon: Palette,
            title: "Criadores em destaque",
            text: "Conheça artistas, estúdios e comunidades que moldam a cultura digital na rede.",
          },
          {
            Icon: CalendarClock,
            title: "Alertas de lançamentos",
            text: "Receba calendários de cunhagem, novidades de listas de acesso e análises do mercado.",
          },
        ].map(({ Icon, title, text }) => (
          <div className="footer-feature" key={title}>
            <span className="feature-icon" aria-hidden="true">
              <Icon size={28} strokeWidth={1.6} />
            </span>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
        <div className="footer-newsletter">
          <h3>Antecipe-se ao próximo lançamento</h3>
          <form onSubmit={subscribe}>
            <Input
              type="email"
              name="email"
              required
              placeholder="digite seu e-mail..."
              aria-label="E-mail para novidades"
              disabled={subscribed}
            />
            <Button type="submit" disabled={subscribed}>
              {subscribed ? <Check size={18} /> : "Enviar"}
            </Button>
          </form>
          <p>
            {subscribed
              ? "Seu interesse foi salvo. Até o próximo lançamento."
              : "Receba lançamentos selecionados, histórias de criadores e novidades do mercado."}
          </p>
        </div>
      </div>
      <div className="footer-contact">
        <Link to="/" className="wordmark">
          KURIO
        </Link>
        <p>
          Feito para colecionadores,
          <br />
          criadores e cultura
        </p>
        <a href="mailto:contato@email.com">contato@email.com</a>
        <a href="tel:+551140028922">+55 11 4002 8922</a>
      </div>
      <div className="footer-links">
        <div>
          <h3>Meu perfil</h3>
          <Link to="/perfil">Meu perfil</Link>
          <Link to="/perfil/colecao">Minha coleção</Link>
          <Link to="/perfil/atividade">Atividade</Link>
          <Link to="/criadores">Estúdio do criador</Link>
          <Link to="/favoritos">Lista de interesse</Link>
        </div>
        <div>
          <h3>Central de ajuda</h3>
          <Link to="/perfil/suporte">Central de ajuda</Link>
          <Link to="/#diario">Como comprar NFTs</Link>
          <Link to="/carteiras">Carteira e segurança</Link>
          <Link to="/#diario">Política do mercado</Link>
          <a href="mailto:contato@email.com?subject=Relatar%20um%20item">
            Denunciar item
          </a>
        </div>
        <div>
          <h3>Coleções</h3>
          {["Arte digital", "Fotografia", "Música", "Arte 3D", "Utilidade"].map(
            (category) => (
              <Link
                key={category}
                to={"/mercado?categoria=" + encodeURIComponent(category)}
              >
                {category}
              </Link>
            ),
          )}
        </div>
        <div>
          <h3>Redes sociais</h3>
          <div className="social-links">
            {[
              [Facebook, "Facebook", "https://facebook.com"],
              [Instagram, "Instagram", "https://instagram.com"],
              [Twitter, "Twitter", "https://x.com"],
              [Linkedin, "LinkedIn", "https://linkedin.com"],
              [Youtube, "YouTube", "https://youtube.com"],
            ].map(([Icon, label, href]) => {
              const SocialIcon = Icon as typeof Facebook;
              return (
                <a
                  key={label as string}
                  href={href as string}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label as string}
                >
                  <SocialIcon size={20} />
                </a>
              );
            })}
          </div>
          <h3 className="wallets-title">Carteiras compatíveis</h3>
          <span className="wallet-badge">
            METAMASK · WALLETCONNECT · COINBASE
          </span>
        </div>
      </div>
      <p className="copyright">© 2026 Kurio. Propriedade digital para todos.</p>
    </footer>
  );
}

export function Toast() {
  const { toast } = useStore();
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("toast", toast && "toast-visible")}
    >
      {toast && (
        <>
          <Check size={17} />
          <span>{toast}</span>
        </>
      )}
    </div>
  );
}

export function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash)
      requestAnimationFrame(() =>
        document
          .getElementById(hash.slice(1))
          ?.scrollIntoView({ behavior: "smooth" }),
      );
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}
