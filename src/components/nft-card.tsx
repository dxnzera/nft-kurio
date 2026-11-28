import { Heart, Search, ShoppingCart } from "lucide-react";
import { Link } from "../lib/router";
import type { Nft } from "../lib/data";
import { useStore } from "../lib/store";
import { cn, eth } from "../lib/utils";

export function NftCard({
  nft,
  compact = false,
}: {
  nft: Nft;
  compact?: boolean;
}) {
  const { favorites, toggleFavorite, addToCart } = useStore();
  const favorite = favorites.includes(nft.id);
  return (
    <article className={cn("nft-card", compact && "nft-card-compact")}>
      <div className="nft-image-wrap">
        <Link to={"/nft/" + nft.id} aria-label={`Ver ${nft.name}`}>
          <img
            src={nft.image}
            alt={nft.name}
            loading="lazy"
            width="450"
            height="450"
          />
        </Link>
        {nft.rare && <span className="rarity-tag">RARO</span>}
        <button
          type="button"
          className={cn("card-favorite", favorite && "is-favorite")}
          aria-label={`${favorite ? "Remover" : "Adicionar"} ${nft.name} ${favorite ? "dos" : "aos"} favoritos`}
          aria-pressed={favorite}
          onClick={() => toggleFavorite(nft.id)}
        >
          <Heart size={18} fill={favorite ? "currentColor" : "none"} />
        </button>
        <div className="card-actions">
          <button
            aria-label={`Adicionar ${nft.name} ao carrinho`}
            onClick={() => addToCart(nft)}
          >
            <ShoppingCart size={20} />
          </button>
          <button
            type="button"
            className={cn(favorite && "is-favorite")}
            aria-label={`Favoritar ${nft.name}`}
            aria-pressed={favorite}
            onClick={() => toggleFavorite(nft.id)}
          >
            <Heart size={20} fill={favorite ? "currentColor" : "none"} />
          </button>
          <Link to={"/nft/" + nft.id} aria-label={`Detalhes de ${nft.name}`}>
            <Search size={22} />
          </Link>
        </div>
      </div>
      <Link to={"/nft/" + nft.id} className="nft-name">
        {nft.name}
      </Link>
      <p className="nft-price">
        {eth(nft.price)} {nft.oldPrice && <del>{eth(nft.oldPrice)}</del>}
      </p>
    </article>
  );
}
