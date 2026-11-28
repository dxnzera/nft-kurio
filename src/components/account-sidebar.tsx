import { useLayoutEffect, useRef } from "react";
import { NavLink } from "../lib/router";
import {
  ArrowDownToLine,
  Activity,
  BadgePercent,
  Heart,
  LogOut,
  Wallet,
  LifeBuoy,
  UserRound,
  LibraryBig,
} from "lucide-react";
import { useStore } from "../lib/store";
import { rememberedSectionPath } from "../lib/account-navigation";
import { useMediaQuery } from "../lib/use-media-query";

export const accountLinks = [
  { href: "/perfil", label: "Dados do perfil", icon: UserRound },
  { href: "/perfil/colecao", label: "Minha coleção", icon: LibraryBig },
  { href: "/carteiras", label: "Carteiras", icon: Wallet },
  { href: "/perfil/atividade", label: "Atividade", icon: Activity },
  { href: "/favoritos", label: "Lista de interesse", icon: Heart },
  { href: "/perfil/ofertas", label: "Ofertas", icon: BadgePercent },
  {
    href: "/perfil/arquivos",
    label: "Arquivos baixados",
    icon: ArrowDownToLine,
  },
  { href: "/perfil/suporte", label: "Suporte", icon: LifeBuoy },
];

export function AccountSidebar() {
  const { logout, accountNavigation, setAccountNavigation } = useStore();
  const navRef = useRef<HTMLElement>(null);
  const mobile = useMediaQuery("(max-width: 767px)");
  useLayoutEffect(() => {
    if (mobile && navRef.current)
      navRef.current.scrollLeft = accountNavigation.scrollLeft || 0;
  }, [mobile, accountNavigation.scrollLeft]);
  return (
    <aside className="account-sidebar">
      <h2>Meu perfil</h2>
      <nav
        ref={navRef}
        aria-label="Configurações do perfil"
        onScroll={(event) => {
          if (!mobile) return;
          const scrollLeft = event.currentTarget.scrollLeft;
          setAccountNavigation((current) =>
            current.scrollLeft === scrollLeft
              ? current
              : { ...current, scrollLeft },
          );
        }}
      >
        {accountLinks.map(({ href, label, icon: Icon }) => (
          <NavLink
            to={rememberedSectionPath(accountNavigation.sections?.[href], href)}
            end
            key={href}
          >
            <Icon size={18} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
        <button
          className="logout"
          onClick={() => {
            void logout();
            setAccountNavigation({
              lastPath: "/perfil",
              scrollLeft: 0,
              sections: {},
            });
          }}
        >
          <LogOut size={18} />
          Sair
        </button>
      </nav>
    </aside>
  );
}
