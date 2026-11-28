import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorBody, setSessionToken } from "../api/client";
import { scenarioNames, type Scenario } from "../api/contracts";
import { Button } from "../components/ui/button";
import { Select } from "../components/collector-fields";
import { Link } from "../lib/router";
import { useStore } from "../lib/store";
export function MockScenariosPage() {
  const client = useQueryClient();
  const { connection } = useStore();
  const control = useQuery({
    queryKey: ["mock-control"],
    queryFn: api.controls,
  });
  const [scenario, setScenario] = useState<Scenario>("success");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  if (import.meta.env.VITE_ENABLE_MOCKS === "false")
    return (
      <main className="site-width empty-state">
        <h1>Ambiente de testes indisponível.</h1>
      </main>
    );
  async function reset() {
    setBusy(true);
    try {
      await api.reset(scenario);
      setSessionToken(null);
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith("kurio.") && key !== "kurio.mock.database.v1")
          localStorage.removeItem(key);
      }
      client.clear();
      window.location.href = "/";
    } catch (error) {
      setFeedback(errorBody(error).message);
      setBusy(false);
    }
  }
  async function event(type: string) {
    try {
      await api.event({
        type,
        id: "emerald-ape",
        price: type === "nft.updated" ? "1.49" : undefined,
        duplicate: true,
        stale: true,
      });
      setFeedback("Evento enviado pelo transporte Socket.IO.");
    } catch (error) {
      setFeedback(errorBody(error).message);
    }
  }
  return (
    <main className="site-width scenario-page">
      <h1>Cenários de avaliação</h1>
      <p>
        Configure a simulação de rede. Restaurar um cenário encerra a sessão e
        reinicia os dados.
      </p>
      <label>
        Cenário
        <Select
          value={scenario}
          onChange={(e) => setScenario(e.target.value as Scenario)}
        >
          {scenarioNames.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </Select>
      </label>
      <Button disabled={busy} onClick={reset}>
        Restaurar cenário
      </Button>
      <p>
        Socket.IO: <strong>{connection}</strong>
      </p>
      <p>Cenário ativo: {control.data?.scenario}</p>
      <div className="scenario-actions">
        <Button variant="outline" onClick={() => event("nft.updated")}>
          Alterar preço do Emerald Ape
        </Button>
        <Button variant="outline" onClick={() => event("session.expired")}>
          Expirar sessão
        </Button>
        <Button
          variant="outline"
          onClick={async () => {
            await api.configure({ connected: connection !== "connected" });
            void control.refetch();
          }}
        >
          Interromper / restabelecer conexão
        </Button>
        <Button
          variant="outline"
          onClick={async () => {
            await api.configure({ scenario: "success", connected: true });
            await client.invalidateQueries();
            setFeedback("Condições de rede restauradas.");
          }}
        >
          Restaurar rede
        </Button>
      </div>
      {feedback && <p role="status">{feedback}</p>}
      <Link to="/">Voltar ao marketplace</Link>
    </main>
  );
}
