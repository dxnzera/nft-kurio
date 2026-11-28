import { useEffect, useMemo, useState } from "react";
import { Link } from "../lib/router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MapPin,
  Plus,
  Search,
} from "lucide-react";
import { Footer } from "../components/layout";
import { NftCard } from "../components/nft-card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../components/ui/dialog";
import { creators, type Creator } from "../lib/creators";
import { useStore } from "../lib/store";
import { useNfts } from "../api/queries";
import { FormSkeleton, ErrorState } from "../components/data-state";
import { cn, readStorage, writeStorage } from "../lib/utils";

export function CreatorsPage() {
  const { user } = useStore();
  const preferenceKey = `kurio.followedCreators:${user?.id || "guest"}`;
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("Todos");
  const [selected, setSelected] = useState<Creator | null>(null);
  const [followed, setFollowed] = useState<string[]>(() =>
    readStorage(preferenceKey, []),
  );
  useEffect(
    () => writeStorage(preferenceKey, followed),
    [preferenceKey, followed],
  );
  const filtered = useMemo(
    () =>
      creators.filter(
        (creator) =>
          (specialty === "Todos" || creator.specialty === specialty) &&
          `${creator.name} ${creator.handle} ${creator.collection} ${creator.location}`
            .toLocaleLowerCase("pt-BR")
            .includes(query.toLocaleLowerCase("pt-BR")),
      ),
    [query, specialty],
  );
  function follow(creator: Creator) {
    setFollowed((current) =>
      current.includes(creator.id)
        ? current.filter((id) => id !== creator.id)
        : [...current, creator.id],
    );
  }
  function followButton(creator: Creator) {
    const following = followed.includes(creator.id);
    return (
      <Button
        variant="outline"
        size="sm"
        className={cn("creator-follow", following && "following")}
        onClick={() => follow(creator)}
        aria-label={`${following ? "Deixar de acompanhar" : "Acompanhar"} ${creator.name}`}
        aria-pressed={following}
      >
        {following ? <Check size={15} /> : <Plus size={15} />}
        {following ? "Seguindo" : "Acompanhar"}
      </Button>
    );
  }
  return (
    <>
      <main className="site-width creators-page">
        <Link to="/" className="creators-back mobile-only">
          <ArrowLeft size={16} />
          Voltar ao início
        </Link>
        <section className="creators-directory" aria-label="Artistas da Kurio">
          <div className="creators-directory-heading">
            <div>
              <h1>Encontre seu próximo artista favorito.</h1>
              <p>Universos diferentes. A mesma vontade de criar.</p>
            </div>
            <label className="creator-search">
              <Search size={19} />
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar artistas"
                aria-label="Buscar artistas"
              />
            </label>
          </div>
          <div
            className="creator-filters"
            role="group"
            aria-label="Filtrar artistas por linguagem"
          >
            {["Todos", "Arte 3D", "Ilustração", "Generativa", "Música"].map(
              (value) => (
                <button
                  key={value}
                  className={cn(specialty === value && "selected")}
                  onClick={() => setSpecialty(value)}
                  aria-pressed={specialty === value}
                >
                  {value}
                </button>
              ),
            )}
          </div>
          {filtered.length ? (
            <div className="creators-grid">
              {filtered.map((creator) => (
                <article
                  className={`creator-card creator-tone-${creator.tone}`}
                  key={creator.id}
                  aria-label={`Artista ${creator.name}`}
                >
                  <button
                    className="creator-cover"
                    onClick={() => setSelected(creator)}
                    aria-label={`Conhecer ${creator.name}`}
                  >
                    <img
                      src={creator.image}
                      alt={`Obra da coleção ${creator.collection}`}
                      loading="lazy"
                      width="450"
                      height="450"
                    />
                    <span>{creator.specialty}</span>
                  </button>
                  <div className="creator-card-content">
                    <div className="creator-identity">
                      <span className="creator-avatar" aria-hidden="true">
                        {creator.initials}
                      </span>
                      <div>
                        <h3>{creator.name}</h3>
                        <span>{creator.handle}</span>
                      </div>
                    </div>
                    <p className="creator-location">
                      <MapPin size={13} />
                      {creator.location}
                    </p>
                    <p className="creator-introduction">
                      {creator.introduction}
                    </p>
                    <div className="creator-collection">
                      <span>SUA COLEÇÃO</span>
                      <strong>{creator.collection}</strong>
                      <small>{creator.works.length} obras selecionadas</small>
                    </div>
                    <div className="creator-card-actions">
                      <button
                        className="text-button"
                        onClick={() => setSelected(creator)}
                      >
                        Conhecer artista <ArrowRight size={16} />
                      </button>
                      {followButton(creator)}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Search size={32} />
              <h3>Nenhum artista por aqui ainda.</h3>
              <p>Experimente outro nome ou uma linguagem diferente.</p>
              <Button
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setSpecialty("Todos");
                }}
              >
                Ver todos os artistas
              </Button>
            </div>
          )}
        </section>
        <section className="creators-closing">
          <div>
            <span className="creators-eyebrow">ARTE COMEÇA COM CONEXÃO</span>
            <h2>Encontrou um olhar que combina com o seu?</h2>
            <p>
              Acompanhe seus artistas favoritos e descubra as obras que contam a
              próxima parte dessa história.
            </p>
          </div>
          <Button asChild>
            <Link to="/mercado">
              Explorar as obras <ArrowRight size={18} />
            </Link>
          </Button>
        </section>
        <p className="creators-editorial-note">
          Universo editorial Kurio · Artistas e histórias fictícios.
        </p>
      </main>
      <Footer />
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent className="creator-profile-dialog">
          {selected && (
            <div className={`creator-tone-${selected.tone}`}>
              <div className="creator-profile-header">
                <span className="creator-avatar" aria-hidden="true">
                  {selected.initials}
                </span>
                <div>
                  <DialogTitle>{selected.name}</DialogTitle>
                  <span className="muted">
                    {selected.handle} · {selected.specialty}
                  </span>
                  <p className="creator-location">
                    <MapPin size={13} />
                    {selected.location}
                  </p>
                </div>
                {followButton(selected)}
              </div>
              <DialogDescription className="creator-profile-bio">
                {selected.biography}
              </DialogDescription>
              <blockquote>
                “{selected.philosophy}”<cite>— {selected.name}</cite>
              </blockquote>
              <div className="creator-portfolio-heading">
                <span>OBRAS SELECIONADAS</span>
                <h3>{selected.collection}</h3>
              </div>
              <div className="creator-portfolio">
                <CreatorPortfolio
                  ids={selected.works}
                  close={() => setSelected(null)}
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function CreatorPortfolio({
  ids,
  close,
}: {
  ids: string[];
  close: () => void;
}) {
  const query = useNfts({ ids: ids.join(","), limit: 9 });
  if (query.isPending) return <FormSkeleton />;
  if (query.isError)
    return (
      <ErrorState error={query.error} retry={() => void query.refetch()} />
    );
  return (
    <>
      {query.data.items.map((nft) => (
        <div
          key={nft.id}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a")) close();
          }}
        >
          <NftCard nft={nft} />
        </div>
      ))}
    </>
  );
}
