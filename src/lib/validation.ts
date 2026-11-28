import { z } from "zod";
export const profileSchema = z.object({
  displayName: z.string().trim().min(2, "Informe seu nome de exibição."),
  username: z.string().trim().min(3, "Use pelo menos 3 caracteres."),
  email: z.email("Informe um e-mail válido."),
  walletName: z.string(),
  ens: z.string(),
  avatar: z.string().optional(),
});
export const walletSchema = z
  .object({
    name: z.string().trim().min(2, "Informe o nome de exibição."),
    nickname: z.string().trim().min(2, "Informe um apelido."),
    network: z.enum(["Ethereum", "Polygon", "Solana"]),
    address: z.string(),
    type: z.enum(["MetaMask", "WalletConnect", "Coinbase Wallet"]),
    email: z.email("Informe um e-mail válido."),
    profileName: z.string().min(2, "Informe o nome do perfil."),
    ens: z.string(),
    referral: z.string(),
    primary: z.boolean(),
  })
  .superRefine((value, ctx) => {
    const pattern =
      value.network === "Solana"
        ? /^[1-9A-HJ-NP-Za-km-z]{32,44}$/
        : /^0x[a-fA-F0-9]{40}$/;
    if (!pattern.test(value.address))
      ctx.addIssue({
        code: "custom",
        path: ["address"],
        message: "Informe um endereço válido para a rede selecionada.",
      });
  });
export function validationFields(error: z.ZodError) {
  return Object.fromEntries(
    error.issues.map((issue) => [String(issue.path[0]), issue.message]),
  );
}
