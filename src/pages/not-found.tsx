import { Link } from "../lib/router";
import { Button } from "../components/ui/button";
export function NotFoundPage() {
  return (
    <main className="site-width empty-state not-found">
      <span className="accent">404</span>
      <h1>Essa página saiu da coleção.</h1>
      <p>Continue explorando e encontre sua próxima obra.</p>
      <Button asChild>
        <Link to="/">Voltar ao início</Link>
      </Button>
    </main>
  );
}
