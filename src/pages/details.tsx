import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "../lib/router";
import {
  ChevronLeft,
  Heart,
  Mail,
  Search,
  ShoppingCart,
  Star,
  Share2,
} from "lucide-react";
import { useNfts, useNft } from "../api/queries";
import { errorBody } from "../api/client";
import { decimal } from "../lib/money";
import { DetailSkeleton, ErrorState } from "../components/data-state";
import { useStore } from "../lib/store";
import { cn, eth } from "../lib/utils";
import { Button } from "../components/ui/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../components/ui/dialog";
import { Breadcrumb, Footer } from "../components/layout";
import { NftCard } from "../components/nft-card";
import { QuantityControl } from "../components/quantity-control";
import { NotFoundPage } from "./not-found";

export function Recommendations({
  title = "Mais desta coleção",
}: {
  title?: string;
}) {
  const [page, setPage] = useState(1);
  const listing = useNfts({ page: page + 1, limit: 5 });
  const nfts = listing.data?.items || [];
  const groups = [0, 1, 2];
  return (
    <section className="recommendations">
      <h2>{title}</h2>
      <div className="recommendation-grid">
        {nfts.map((nft) => (
          <NftCard key={nft.id} nft={nft} compact />
        ))}
      </div>
      <div className="carousel-dots">
        {groups.map((_, i) => (
          <button
            key={i}
            className={cn(page === i && "active")}
            aria-label={`Ver grupo ${i + 1}`}
            aria-pressed={page === i}
            onClick={() => setPage(i)}
          />
        ))}
      </div>
    </section>
  );
}

export function DetailsPage() {
  const { id } = useParams();
  const nftQuery = useNft(id || "");
  const nft = nftQuery.data;
  const { favorites, toggleFavorite, addToCart, notify, cartBusy } = useStore();
  const [quantity, setQuantity] = useState(1);
  const [edition, setEdition] = useState("");
  const [zoom, setZoom] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const navigate = useNavigate();
  useEffect(() => {
    setQuantity(1);
    setEdition("");
    setActiveImage(0);
  }, [id]);
  if (nftQuery.isPending) return <DetailSkeleton />;
  if (nftQuery.isError)
    return errorBody(nftQuery.error).code === "NFT_NOT_FOUND" ? (
      <NotFoundPage />
    ) : (
      <main className="site-width">
        <ErrorState
          error={nftQuery.error}
          retry={() => void nftQuery.refetch()}
        />
      </main>
    );
  if (!nft) return <NotFoundPage />;
  const chosenEdition = edition || nft.edition.toUpperCase();
  const available =
    nft.editions.find((option) => option.id === chosenEdition)?.available || 0;
  const favorite = favorites.includes(nft.id);
  async function share() {
    try {
      if (navigator.share)
        await navigator.share({ title: nft!.name, url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        notify("Link do NFT copiado");
      }
    } catch {
      notify("Compartilhamento cancelado");
    }
  }
  return (
    <>
      <main className="site-width details-page">
        <Breadcrumb>{null}</Breadcrumb>
        <div className="detail-mobile-toolbar">
          <Link to="/" className="round-icon" aria-label="Voltar ao catálogo">
            <ChevronLeft size={22} aria-hidden="true" />
          </Link>
          <button
            className={cn("round-icon", favorite && "is-favorite")}
            onClick={() => toggleFavorite(nft.id)}
            aria-label="Favoritar NFT"
            aria-pressed={favorite}
          >
            <Heart size={19} fill={favorite ? "currentColor" : "none"} />
          </button>
        </div>
        <div className="detail-overview">
          <div className="detail-gallery">
            <div className="detail-thumbnails">
              {nft.images.map((image, i) => (
                <button
                  key={i}
                  className={cn(activeImage === i && "selected")}
                  onClick={() => setActiveImage(i)}
                  aria-label={`Ver imagem ${i + 1}`}
                  aria-pressed={activeImage === i}
                >
                  <img src={image} alt={`${nft.name}, imagem ${i + 1}`} />
                </button>
              ))}
            </div>
            <div className="detail-main-image">
              <img
                src={nft.image}
                alt={nft.name}
                style={{ objectPosition: `${50 + activeImage * 2}% center` }}
                width="450"
                height="450"
              />
              <button
                className="zoom-button"
                onClick={() => setZoom(true)}
                aria-label="Ampliar imagem"
              >
                <Search size={24} />
              </button>
            </div>
          </div>
          <section className="detail-information">
            <div className="detail-title-row">
              <h1>{nft.name}</h1>
              <span className="mobile-rating">
                <Star size={15} fill="currentColor" />
                {nft.rating}({nft.reviewCount})
              </span>
            </div>
            <div className="detail-price-row">
              <strong>{eth(nft.price)}</strong>
              <div className="rating">
                <span>
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Star key={i} size={14} fill="currentColor" />
                  ))}
                </span>
                {nft.reviewCount} avaliações de colecionadores
              </div>
            </div>
            <h2 className="desktop-only">Sobre este NFT:</h2>
            <p className="nft-description">
              Um colecionável digital{" "}
              <span className="mobile-only">{edition || nft.edition} </span>
              finalizado à mão da coleção Kurio Editions, verificado na{" "}
              {nft.network}
              <span className="desktop-only">
                , com arte desbloqueável e acesso para colecionadores
              </span>
              .
            </p>
            <h2>Edição:</h2>
            <div className="edition-options" role="group" aria-label="Edição">
              {nft.editions.map(({ id: value, available: stock }) => (
                <button
                  key={value}
                  className={cn(
                    (edition || nft.edition.toUpperCase()) === value &&
                      "selected",
                  )}
                  aria-pressed={
                    (edition || nft.edition.toUpperCase()) === value
                  }
                  disabled={!stock}
                  title={stock ? `${stock} disponíveis` : "Edição esgotada"}
                  onClick={() => {
                    setEdition(value);
                    setQuantity(1);
                  }}
                >
                  {value}
                </button>
              ))}
            </div>
            <div className="desktop-buy-row">
              <QuantityControl
                quantity={quantity}
                onChange={setQuantity}
                maximum={available}
              />
              <Button
                disabled={cartBusy || !available || quantity > available}
                onClick={async () => {
                  if (await addToCart(nft, quantity, chosenEdition))
                    void navigate("/carrinho");
                }}
              >
                COMPRAR
              </Button>
              <Button
                variant="outline"
                onClick={() => toggleFavorite(nft.id)}
                aria-pressed={favorite}
              >
                <Heart size={21} fill={favorite ? "currentColor" : "none"} />
                {favorite ? "Favoritado" : "Favoritar"}
              </Button>
            </div>
            {!available && (
              <p className="form-error" role="status">
                Esta edição está esgotada. Escolha outra edição.
              </p>
            )}
            <div className="nft-metadata">
              <p>ID do token: #{nft.token}</p>
              <p>Coleção: Kurio Apes</p>
              <p>
                Atributos:{" "}
                {nft.image.includes("emerald")
                  ? "Óculos, Esmeralda, Raro"
                  : "Kurio Editions, Arte digital"}
              </p>
            </div>
            <div className="detail-share desktop-only">
              <strong>Compartilhar este NFT:</strong>
              <button aria-label="Compartilhar NFT" onClick={share}>
                <Share2 size={17} />
              </button>
              <a
                href={`mailto:?subject=${encodeURIComponent(nft.name)}&body=${encodeURIComponent(location.href)}`}
                aria-label="Compartilhar por e-mail"
              >
                <Mail size={17} />
              </a>
            </div>
          </section>
        </div>
        <div className="mobile-purchase">
          <div>
            <span>Qtd.</span>
            <QuantityControl
              quantity={quantity}
              onChange={setQuantity}
              maximum={available}
            />
            <strong>{eth(decimal(nft.price).times(quantity).toFixed())}</strong>
          </div>
          <div>
            <Button
              disabled={cartBusy || !available || quantity > available}
              onClick={async () => {
                if (await addToCart(nft, quantity, chosenEdition))
                  void navigate("/carrinho");
              }}
            >
              Comprar NFT
            </Button>
            <button
              className="round-icon"
              aria-label="Adicionar NFT ao carrinho"
              disabled={cartBusy || !available || quantity > available}
              onClick={() => void addToCart(nft, quantity, chosenEdition)}
            >
              <ShoppingCart size={21} />
            </button>
          </div>
        </div>
        <Tabs defaultValue="details" className="detail-tabs">
          <TabsList className="tabs-list">
            <TabsTrigger value="details">Detalhes do NFT</TabsTrigger>
            <TabsTrigger value="reviews">
              Avaliações de colecionadores ({nft.reviewCount})
            </TabsTrigger>
          </TabsList>
          <TabsContent value="details" className="detail-tab-content">
            <p>
              {nft.name} é uma obra digital {edition || nft.edition} finalizada
              à mão da coleção Kurio Editions. Cada atributo fica armazenado nos
              metadados do token e verificado na {nft.network}. A obra explora
              identidade, movimento e luz em um mundo digital sem fronteiras.
            </p>
            <p>
              A propriedade inclui a arte em alta resolução, lançamentos
              exclusivos para colecionadores e um registro permanente de
              procedência registrada na rede. Nova Sato recebe 5% de direitos
              autorais nas vendas secundárias, apoiando novos trabalhos e
              lançamentos da comunidade.
            </p>
            <dl>
              <dt>Rede:</dt>
              <dd>
                Cunhado na {nft.network} com procedência imutável e metadados
                armazenados no IPFS.
              </dd>
              <dt>Contrato:</dt>
              <dd>
                Direitos autorais do criador: 5% nas vendas secundárias, pagos
                automaticamente pelos mercados compatíveis.
              </dd>
              <dt>Direitos autorais:</dt>
              <dd>0x7A42...19E8 · Contrato inteligente ERC-721 verificado.</dd>
            </dl>
          </TabsContent>
          <TabsContent
            value="reviews"
            className="detail-tab-content reviews-content"
          >
            <div className="review-rating">
              <Star fill="currentColor" />
              <strong>{nft.rating} de 5</strong>
              <span>{nft.reviewCount} avaliações de colecionadores</span>
            </div>
            {nft.reviews.map(({ author: name, text }) => (
              <article key={name}>
                <strong>{name}</strong>
                <span className="review-stars">★★★★★</span>
                <p>{text}</p>
              </article>
            ))}
          </TabsContent>
        </Tabs>
        <Recommendations />
      </main>
      <Footer />
      <Dialog open={zoom} onOpenChange={setZoom}>
        <DialogContent className="zoom-dialog">
          <DialogTitle className="sr-only">{nft.name}</DialogTitle>
          <DialogDescription className="sr-only">
            Visualização ampliada da arte.
          </DialogDescription>
          <img src={nft.image} alt={nft.name} />
        </DialogContent>
      </Dialog>
    </>
  );
}
