import {
  Link as RouterLink,
  Outlet,
  useLocation as useRouterLocation,
  useNavigate as useRouterNavigate,
  useParams as useRouterParams,
  useRouter,
} from "@tanstack/react-router";
import { useMemo, type AnchorHTMLAttributes } from "react";

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  to: string;
};
function destination(to: string) {
  const url = new URL(to, window.location.origin);
  return {
    to: url.pathname,
    search: Object.fromEntries(url.searchParams),
    hash: url.hash.slice(1),
  };
}
export function Link({ to, ...props }: LinkProps) {
  return (
    <RouterLink
      {...destination(to)}
      activeOptions={{ exact: true, includeSearch: false, includeHash: true }}
      activeProps={{}}
      {...props}
    />
  );
}
export function NavLink({
  to,
  end = false,
  className,
  ...props
}: Omit<LinkProps, "className"> & {
  end?: boolean;
  className?: string | ((state: { isActive: boolean }) => string);
}) {
  const { pathname } = useLocation();
  const target = new URL(to, window.location.origin).pathname;
  const active = end
    ? pathname === target
    : pathname === target || pathname.startsWith(target + "/");
  return (
    <Link
      to={to}
      className={
        typeof className === "function"
          ? className({ isActive: active })
          : [className, active ? "active" : ""].filter(Boolean).join(" ")
      }
      aria-current={active ? "page" : undefined}
      {...props}
    />
  );
}
export function useLocation() {
  const location = useRouterLocation();
  return {
    pathname: location.pathname,
    search: location.searchStr,
    hash: location.hash ? "#" + location.hash : "",
    href: location.href,
  };
}
export function useNavigate() {
  const navigate = useRouterNavigate();
  const router = useRouter();
  return (to: string | number, options?: { replace?: boolean }) =>
    typeof to === "number"
      ? router.history.go(to)
      : navigate({ ...destination(to), replace: options?.replace });
}
export function useParams() {
  return useRouterParams({ strict: false }) as Record<
    string,
    string | undefined
  >;
}
export function useSearchParams() {
  const location = useLocation();
  const navigate = useRouterNavigate();
  const params = useMemo(
    () => new URLSearchParams(location.search),
    [location.search],
  );
  function setParams(
    next:
      | URLSearchParams
      | Record<string, string>
      | ((previous: URLSearchParams) => URLSearchParams),
    options?: { replace?: boolean },
  ) {
    const value =
      typeof next === "function" ? next(params) : new URLSearchParams(next);
    void navigate({
      to: location.pathname,
      search: Object.fromEntries(value),
      hash: location.hash.slice(1),
      replace: options?.replace,
    });
  }
  return [params, setParams] as const;
}
export { Outlet };
