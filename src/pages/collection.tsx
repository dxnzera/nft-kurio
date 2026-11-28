import { useMemo, useState } from "react";
import { Link, useSearchParams } from "../lib/router";
import {
  ArrowRight,
  Clock3,
  FileText,
  LibraryBig,
  Search,
  Layers3,
  X,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../components/ui/dialog";
import { useStore } from "../lib/store";
import { collectOwnedWorks } from "../lib/collection";
import { FormSkeleton, ErrorState } from "../components/data-state";

function dateLabel(date: string) {
  return new Date(date).toLocaleDateString("pt-BR");
}

export function CollectionPage() {
  const { orders, ordersLoading, ordersError, refetchOrders } = useStore();
  const [params, setParams] = useSearchParams();
  const [selected, setSelected] = useState<string | null>(null);
  const works = useMemo(() => collectOwnedWorks(orders), [orders]);
  const query = params.get("q") || "";
  const network = params.get("rede") || "";
  const sort = params.get("ordem") || "recent";
  const networks = [...new Set(works.map((work) => work.nft.network))];
  const visible = works.filter(
    (work) =>
      (!network || work.nft.network === network) &&
      work.nft.name
        .toLocaleLowerCase("pt-BR")
        .includes(query.trim().toLocaleLowerCase("pt-BR")),
  );
  if (sort === "name")
    visible.sort((a, b) => a.nft.name.localeCompare(b.nft.name, "pt-BR"));
  if (sort === "quantity") visible.sort((a, b) => b.quantity - a.quantity);
  const selectedWork = works.find((work) => work.key === selected);
  function filter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }
  return (
    <>
      <h1>Minha coleção</h1>
      <p className="collection-description">
        Suas obras e os registros dos seus pedidos de demonstração, em um só
        lugar.
      </p>
      {ordersLoading ? (
        <FormSkeleton />
      ) : ordersError ? (
        <ErrorState error={ordersError} retry={() => void refetchOrders()} />
      ) : works.length ? (
        <>
          <dl className="collection-summary">
            <div>
              <dt>
                <LibraryBig size={17} />
                Obras
              </dt>
              <dd>{new Set(works.map((work) => work.nft.id)).size}</dd>
            </div>
            <div>
              <dt>
                <Layers3 size={17} aria-hidden="true" />
                Edições
              </dt>
              <dd>{works.reduce((sum, work) => sum + work.quantity, 0)}</dd>
            </div>
            <div>
              <dt>
                <Clock3 size={17} />
                Última aquisição
              </dt>
              <dd>{dateLabel(works[0].acquiredAt)}</dd>
            </div>
          </dl>
          <div className="collection-toolbar">
            <label className="collection-search">
              <Search size={18} />
              <Input
                type="search"
                value={query}
                onChange={(event) => filter("q", event.target.value)}
                placeholder="Buscar na minha coleção"
                aria-label="Buscar na minha coleção"
              />
            </label>
            <select
              aria-label="Filtrar coleção por rede"
              value={network}
              onChange={(event) => filter("rede", event.target.value)}
            >
              <option value="">Todas as redes</option>
              {networks.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            <select
              aria-label="Ordenar minha coleção"
              value={sort}
              onChange={(event) => filter("ordem", event.target.value)}
            >
              <option value="recent">Mais recentes</option>
              <option value="name">Nome: A–Z</option>
              <option value="quantity">Mais edições</option>
            </select>
          </div>
          {visible.length ? (
            <div className="owned-work-grid">
              {visible.map((work) => (
                <article
                  className="owned-work-card"
                  key={work.key}
                  aria-label={`${work.nft.name}, edição ${work.edition}`}
                >
                  <Link
                    className="owned-work-image"
                    to={`/nft/${work.nft.id}`}
                    aria-label={`Ver ${work.nft.name}`}
                  >
                    <img
                      src={work.nft.image}
                      alt={work.nft.name}
                      width="450"
                      height="450"
                      loading="lazy"
                    />
                    <span>
                      {work.quantity}{" "}
                      {work.quantity === 1 ? "edição" : "edições"}
                    </span>
                  </Link>
                  <div className="owned-work-content">
                    <Link to={`/nft/${work.nft.id}`}>
                      <h2>{work.nft.name}</h2>
                    </Link>
                    <p>
                      {work.nft.network} · Edição {work.edition}
                    </p>
                    <small>Adquirido em {dateLabel(work.acquiredAt)}</small>
                    <button
                      className="text-button"
                      onClick={() => setSelected(work.key)}
                      aria-label={`Ver comprovantes de ${work.nft.name}`}
                    >
                      <FileText size={15} />
                      Ver comprovantes <ArrowRight size={15} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state collection-filter-empty">
              <Search size={32} />
              <h2>Nenhuma obra com esses filtros.</h2>
              <p>Experimente outro nome ou escolha outra rede.</p>
              <Button variant="outline" onClick={() => setParams({})}>
                <X size={15} />
                Limpar filtros
              </Button>
            </div>
          )}
          <div className="collection-actions">
            <Button asChild variant="outline">
              <Link to="/mercado">
                Descobrir novas obras <ArrowRight size={17} />
              </Link>
            </Button>
            <Link className="text-button" to="/perfil/atividade">
              Ver meu histórico
            </Link>
          </div>
        </>
      ) : (
        <div className="empty-state collection-empty">
          <LibraryBig size={44} />
          <h2>Sua primeira obra abre uma nova história.</h2>
          <p>
            As obras dos seus pedidos concluídos aparecem aqui automaticamente.
            Explore o mercado e encontre a primeira peça da sua coleção.
          </p>
          <Button asChild>
            <Link to="/mercado">
              Encontrar minha primeira obra <ArrowRight size={17} />
            </Link>
          </Button>
          <Link to="/perfil/atividade" className="text-button">
            Ver meu histórico
          </Link>
        </div>
      )}
      <Dialog
        open={Boolean(selectedWork)}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent className="collection-receipts-dialog">
          {selectedWork && (
            <>
              <DialogTitle>Comprovantes de {selectedWork.nft.name}</DialogTitle>
              <DialogDescription>
                Histórico de aquisições da edição {selectedWork.edition}. Os
                pedidos desta coleção são de demonstração.
              </DialogDescription>
              <div className="collection-receipt-art">
                <img
                  src={selectedWork.nft.image}
                  alt={selectedWork.nft.name}
                  width="70"
                  height="70"
                />
                <div>
                  <strong>{selectedWork.nft.name}</strong>
                  <p>
                    {selectedWork.quantity}{" "}
                    {selectedWork.quantity === 1
                      ? "edição na coleção"
                      : "edições na coleção"}
                  </p>
                </div>
              </div>
              <div className="collection-receipts">
                {selectedWork.acquisitions.map(({ order, quantity }, index) => (
                  <div
                    className="collection-receipt"
                    key={`${order.id}-${index}`}
                  >
                    <div>
                      <strong>{dateLabel(order.date)}</strong>
                      <span>
                        {quantity} {quantity === 1 ? "edição" : "edições"} ·{" "}
                        {order.wallet}
                      </span>
                    </div>
                    <Link
                      className="text-button"
                      to={`/pedido/${order.id}`}
                      onClick={() => setSelected(null)}
                    >
                      Ver pedido <ArrowRight size={15} />
                    </Link>
                  </div>
                ))}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
