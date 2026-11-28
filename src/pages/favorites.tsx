import { useState } from "react";
import { Link } from "../lib/router";
import { ArrowRight, Heart, Trash2 } from "lucide-react";
import { NftCard } from "../components/nft-card";
import { Button } from "../components/ui/button";
import { decimal } from "../lib/money";
import { CatalogSkeleton, ErrorState } from "../components/data-state";
import { useStore } from "../lib/store";

export function FavoritesPage() {
  const {
    favoriteNfts,
    toggleFavorite,
    favoritesLoading,
    favoritesError,
    refetchFavorites,
  } = useStore();
  const [sort, setSort] = useState("recent");
  const works = [...favoriteNfts].reverse();
  if (sort === "low")
    works.sort((a, b) => decimal(a.price).comparedTo(b.price));
  if (sort === "high")
    works.sort((a, b) => decimal(b.price).comparedTo(a.price));
  return (
    <>
      <h1>Lista de interesse</h1>
      {favoritesLoading ? (
        <CatalogSkeleton />
      ) : favoritesError ? (
        <ErrorState
          error={favoritesError}
          retry={() => void refetchFavorites()}
        />
      ) : works.length ? (
        <>
          <div className="favorites-toolbar">
            <p>
              {works.length}{" "}
              {works.length === 1
                ? "obra salva para acompanhar"
                : "obras salvas para acompanhar"}
            </p>
            <label>
              Ordenar por
              <SelectSort value={sort} onChange={setSort} />
            </label>
          </div>
          <div className="favorites-grid">
            {works.map((nft) => (
              <div className="favorite-item" key={nft.id}>
                <NftCard nft={nft} />
                <button
                  type="button"
                  className="favorite-remove"
                  onClick={() => toggleFavorite(nft.id)}
                  aria-label={`Remover ${nft.name} da lista de interesse`}
                >
                  <Trash2 size={16} aria-hidden="true" />
                  Remover
                </button>
              </div>
            ))}
          </div>
          <Button asChild variant="outline" className="favorites-explore">
            <Link to="/mercado">
              Descobrir outras obras <ArrowRight size={17} />
            </Link>
          </Button>
        </>
      ) : (
        <div className="empty-state favorites-empty">
          <Heart size={42} />
          <h2>Sua lista de interesse começa aqui.</h2>
          <p>
            Toque no coração de uma obra para guardá-la. Você pode voltar a ela
            quando quiser.
          </p>
          <Button asChild>
            <Link to="/mercado">
              Explorar coleções <ArrowRight size={17} />
            </Link>
          </Button>
          <Link to="/perfil" className="text-button">
            Voltar ao meu perfil
          </Link>
        </div>
      )}
    </>
  );
}

function SelectSort({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <select
      aria-label="Ordenar lista de interesse"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="recent">Adicionados recentemente</option>
      <option value="low">Menor preço</option>
      <option value="high">Maior preço</option>
    </select>
  );
}
