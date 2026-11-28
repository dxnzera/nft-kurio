export type AccountNavigation = {
  lastPath: string;
  scrollLeft: number;
  sections: Record<string, string>;
};

const accountPaths = [
  "/perfil",
  "/perfil/colecao",
  "/carteiras",
  "/perfil/atividade",
  "/favoritos",
  "/perfil/ofertas",
  "/perfil/arquivos",
  "/perfil/suporte",
];

export function isAccountPath(pathname: string) {
  return accountPaths.includes(pathname);
}
export function isProfilePath(pathname: string) {
  return pathname !== "/favoritos" && isAccountPath(pathname);
}

export function rememberedAccountPath(
  path: string | undefined,
  fallback = "/perfil",
) {
  return path && isAccountPath(path.split("?")[0]) ? path : fallback;
}

export function rememberedSectionPath(
  path: string | undefined,
  section: string,
) {
  return path?.split("?")[0] === section
    ? rememberedAccountPath(path, section)
    : section;
}
