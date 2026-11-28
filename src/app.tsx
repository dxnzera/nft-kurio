import { QueryClientProvider } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  Outlet,
  redirect,
  RouterProvider,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import { BottomNav, Header, ScrollToTop, Toast } from "./components/layout";
import { StoreProvider, useStore } from "./lib/store";
import { useLocation } from "./lib/router";
import { HomePage } from "./pages/home";
import { DetailsPage } from "./pages/details";
import { AuthPage } from "./pages/auth";
import { AccountPage } from "./pages/account";
import { CartPage, CheckoutPage, ConfirmationPage } from "./pages/commerce";
import { NotFoundPage } from "./pages/not-found";
import { CreatorsPage } from "./pages/creators";
import { FavoritesPage } from "./pages/favorites";
import { CollectionPage } from "./pages/collection";
import { AccountLayout } from "./components/account-layout";
import { ErrorState, FormSkeleton } from "./components/data-state";
import { queryClient, sessionOptions } from "./api/queries";
import { MockScenariosPage } from "./pages/scenarios";

function Shell() {
  const { connection } = useStore();
  const { pathname } = useLocation();
  const hasBottomNav =
    [
      "/",
      "/mercado",
      "/criadores",
      "/favoritos",
      "/carrinho",
      "/carteiras",
    ].includes(pathname) ||
    pathname === "/perfil" ||
    pathname.startsWith("/perfil/");
  return (
    <>
      <a className="skip-link" href="#main-content">
        Pular para o conteúdo
      </a>
      <ScrollToTop />
      {!pathname.startsWith("/pedido/") && <Header />}
      <div
        id="main-content"
        data-connection={connection}
        tabIndex={-1}
        className={hasBottomNav ? "with-mobile-nav" : undefined}
      >
        <Outlet />
      </div>
      {hasBottomNav && <BottomNav />}
      <Toast />
    </>
  );
}
function Root() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
const root = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Root,
  notFoundComponent: NotFoundPage,
  pendingComponent: () => (
    <main className="site-width route-pending">
      <FormSkeleton />
    </main>
  ),
  errorComponent: ({ error, reset }: ErrorComponentProps) => (
    <main className="site-width">
      <ErrorState error={error} retry={reset} />
    </main>
  ),
});
const validateSearch = (input: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(input)
      .filter(
        ([, value]) => typeof value === "string" || typeof value === "number",
      )
      .map(([key, value]) => [key, String(value)]),
  );
function route(path: string, component: () => React.JSX.Element) {
  return createRoute({
    getParentRoute: () => root,
    path,
    component,
    validateSearch,
  });
}
async function requireSession({
  context,
  location,
}: {
  context: { queryClient: QueryClient };
  location: { href: string };
}) {
  const session = await context.queryClient.fetchQuery(sessionOptions);
  if (!session)
    throw redirect({ to: "/entrar", search: { redirect: location.href } });
  return { session };
}
const account = createRoute({
  getParentRoute: () => root,
  id: "account",
  beforeLoad: requireSession,
  component: AccountLayout,
});
const profile = createRoute({
  getParentRoute: () => account,
  path: "/perfil",
  component: AccountPage,
});
const collection = createRoute({
  getParentRoute: () => account,
  path: "/perfil/colecao",
  component: CollectionPage,
  validateSearch,
});
const section = createRoute({
  getParentRoute: () => account,
  path: "/perfil/$section",
  component: AccountPage,
});
const favorites = createRoute({
  getParentRoute: () => account,
  path: "/favoritos",
  component: FavoritesPage,
  validateSearch,
});
const wallets = createRoute({
  getParentRoute: () => account,
  path: "/carteiras",
  component: AccountPage,
});
const checkout = createRoute({
  getParentRoute: () => root,
  path: "/pagamento",
  beforeLoad: requireSession,
  component: CheckoutPage,
});
const order = createRoute({
  getParentRoute: () => root,
  path: "/pedido/$id",
  beforeLoad: requireSession,
  component: ConfirmationPage,
});
const tree = root.addChildren([
  route("/", HomePage),
  route("/mercado", HomePage),
  route("/criadores", CreatorsPage),
  route("/nft/$id", DetailsPage),
  route("/entrar", AuthPage),
  route("/cadastro", AuthPage),
  route("/carrinho", CartPage),
  route("/cenarios", MockScenariosPage),
  checkout,
  order,
  account.addChildren([profile, collection, section, favorites, wallets]),
]);
export const router = createRouter({
  routeTree: tree,
  context: { queryClient },
  parseSearch: (search) => Object.fromEntries(new URLSearchParams(search)),
  stringifySearch: (search) => {
    const value = new URLSearchParams(
      Object.entries(search)
        .filter(([, value]) => value !== undefined && value !== null)
        .map(([key, value]) => [key, String(value)]),
    );
    return value.size ? "?" + value.toString() : "";
  },
  defaultPreload: "intent",
  defaultPreloadStaleTime: 0,
  defaultPendingMs: 120,
  defaultPendingMinMs: 150,
});
export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
