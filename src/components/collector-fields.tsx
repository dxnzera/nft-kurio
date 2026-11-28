import {
  useContext,
  useState,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import { ChevronDown } from "lucide-react";
import { FormErrorsContext, Input, Textarea } from "./ui/input";
import { useStore } from "../lib/store";
import type { Wallet } from "../api/contracts";

export function Field({
  label,
  required,
  children,
  className = "",
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={"field " + className}>
      <span>
        {label}
        {required && <span className="required">*</span>}
      </span>
      {children}
    </label>
  );
}
export function Select({
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  const errors = useContext(FormErrorsContext);
  const error = errors[props.name || ""];
  return (
    <>
      <div className="select-wrap">
        <select
          className="input"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${props.name}-error` : undefined}
          {...props}
        >
          {children}
        </select>
        <ChevronDown size={16} />
      </div>
      {error && (
        <p id={`${props.name}-error`} className="form-error">
          {error}
        </p>
      )}
    </>
  );
}
export function EnsField({ value = "" }: { value?: string }) {
  return (
    <div className="ens-field">
      <Select aria-label="Extensão ENS" name="ensExtension" defaultValue=".eth">
        <option>.eth</option>
        <option>.sol</option>
      </Select>
      <Input name="ens" aria-label="Nome ENS" defaultValue={value} />
    </div>
  );
}
export function CollectorFields({
  wallet = false,
  initialWallet,
  secondary = false,
  errors = {},
  readOnlyWallet = false,
}: {
  wallet?: boolean;
  initialWallet?: Wallet;
  secondary?: boolean;
  errors?: Record<string, string>;
  readOnlyWallet?: boolean;
}) {
  const { profile, wallets } = useStore();
  const existing =
    initialWallet ||
    wallets.find((wallet) => (secondary ? !wallet.primary : wallet.primary));
  const [network, setNetwork] = useState(existing?.network || "");
  const [otherWallet, setOtherWallet] = useState(false);
  const addressPattern =
    network === "Solana" ? "[1-9A-HJ-NP-Za-km-z]{32,44}" : "0x[a-fA-F0-9]{40}";
  return (
    <FormErrorsContext.Provider value={errors}>
      <div className="collector-fields">
        <Field label="Nome de exibição" required>
          <Input
            name="displayName"
            required
            defaultValue={
              wallet
                ? existing?.name || profile.displayName
                : profile.displayName
            }
            autoComplete="name"
          />
        </Field>
        <Field
          label={wallet ? "Apelido da carteira" : "Nome de usuário"}
          required
        >
          <Input
            name="nickname"
            required
            defaultValue={wallet ? existing?.nickname : profile.username}
            autoComplete="username"
          />
        </Field>
        <Field label="Rede" required>
          <Select
            disabled={readOnlyWallet}
            name="network"
            required
            value={network}
            onChange={(event) => setNetwork(event.target.value)}
          >
            <option value="" disabled>
              Selecione uma rede
            </option>
            <option>Ethereum</option>
            <option>Polygon</option>
            <option>Solana</option>
          </Select>
        </Field>
        <Field label="Nome do perfil" required>
          <Input
            name="profileName"
            required
            defaultValue={existing?.profileName || profile.username}
          />
        </Field>
        <Field label="Endereço da carteira" required>
          <Input
            readOnly={readOnlyWallet}
            name="address"
            required
            placeholder="Endereço 0x da carteira"
            defaultValue={existing?.address}
            minLength={10}
            pattern={addressPattern}
            title={
              network === "Solana"
                ? "Endereço Solana com 32 a 44 caracteres"
                : "0x seguido de 40 caracteres hexadecimais"
            }
          />
        </Field>
        <Field label="Carteira secundária" className="unlabeled-field">
          <Input
            name="secondary"
            placeholder="ENS ou carteira secundária (opcional)"
            aria-label="ENS ou carteira secundária"
          />
        </Field>
        <Field label="Tipo de carteira" required>
          <Select
            disabled={readOnlyWallet}
            name="type"
            required
            defaultValue={existing?.type || ""}
          >
            <option value="" disabled>
              Selecione uma carteira
            </option>
            <option>MetaMask</option>
            <option>WalletConnect</option>
            <option>Coinbase Wallet</option>
          </Select>
        </Field>
        <Field label="Código de indicação">
          <Input name="referral" defaultValue={existing?.referral} />
        </Field>
        <Field label="E-mail" required>
          <Input
            type="email"
            name="email"
            required
            defaultValue={existing?.email || profile.email}
            autoComplete="email"
          />
        </Field>
        <Field label="Nome ENS">
          <EnsField value={existing?.ens || profile.ens} />
        </Field>
        {!wallet && !readOnlyWallet && (
          <>
            <label className="checkbox-field">
              <input
                type="checkbox"
                name="otherWallet"
                checked={otherWallet}
                onChange={(event) => setOtherWallet(event.target.checked)}
              />
              Usar outra carteira?
            </label>
            {otherWallet && (
              <Field label="Outra carteira" required>
                <Input
                  name="otherAddress"
                  required
                  pattern={addressPattern}
                  placeholder="Endereço da carteira para receber os NFTs"
                />
              </Field>
            )}
            <Field
              label="Observação do colecionador (opcional)"
              className="collector-note"
            >
              <Textarea name="note" rows={6} />
            </Field>
          </>
        )}
      </div>
    </FormErrorsContext.Provider>
  );
}
