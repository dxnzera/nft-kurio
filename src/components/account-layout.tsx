import { useEffect } from "react";
import { Outlet, useLocation } from "../lib/router";
import { AccountSidebar, accountLinks } from "./account-sidebar";
import { MobileHeading } from "./layout";
import { useStore } from "../lib/store";
import { cn } from "../lib/utils";
import { isAccountPath, isProfilePath } from "../lib/account-navigation";

export function AccountLayout() {
  const { pathname, search } = useLocation();
  const { setAccountNavigation } = useStore();
  const title =
    pathname === "/perfil"
      ? "Meu perfil"
      : accountLinks.find((link) => link.href === pathname)?.label ||
        "Meu perfil";
  useEffect(() => {
    if (!isAccountPath(pathname)) return;
    const path = pathname + search;
    setAccountNavigation((current) => {
      if (
        current.sections?.[pathname] === path &&
        (!isProfilePath(pathname) || current.lastPath === path)
      )
        return current;
      return {
        ...current,
        lastPath: isProfilePath(pathname) ? path : current.lastPath,
        sections: { ...current.sections, [pathname]: path },
      };
    });
  }, [pathname, search, setAccountNavigation]);
  return (
    <main
      className={cn(
        "site-width account-page",
        pathname === "/favoritos" && "favorites-page",
        pathname === "/perfil/colecao" && "collection-page",
      )}
    >
      <MobileHeading
        title={title}
        back={pathname === "/perfil" ? "/" : "/perfil"}
      />
      <div className="account-layout">
        <AccountSidebar />
        <section className="account-content">
          <Outlet />
        </section>
      </div>
    </main>
  );
}
