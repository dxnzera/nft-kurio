import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useSearchParams } from "../lib/router";
import {
  ArrowRight,
  ChevronRight,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { articles, images } from "../lib/data";
import { useMediaQuery } from "../lib/use-media-query";
import { cn } from "../lib/utils";
import { useNfts } from "../api/queries";
import { categories as categoryNames, networks } from "../api/contracts";
import { CatalogSkeleton, ErrorState } from "../components/data-state";
import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../components/ui/dialog";
import { Slider } from "../components/ui/slider";
import { NftCard } from "../components/nft-card";
import { Footer } from "../components/layout";

export function HomePage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const [search, setSearch] = useState(params.get("q") || "");
  const [filterOpen, setFilterOpen] = useState(false);
  const [prices, setPrices] = useState([0.02, 12.3]);
  const appliedPrices = [
    Number(params.get("min") || 0.02),
    Number(params.get("max") || 12.3),
  ];
  const tab = params.get("aba") || "all";
  const sort = params.get("ordem") || "recent";
  const page = Math.max(1, Number(params.get("pagina")) || 1);
  const [slide, setSlide] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  useEffect(() => {
    if (reducedMotion || heroPaused) return;
    const timer = window.setTimeout(
      () => setSlide((current) => (current + 1) % 3),
      6000,
    );
    return () => window.clearTimeout(timer);
  }, [slide, reducedMotion, heroPaused]);
  const [article, setArticle] = useState<number | null>(null);
  const category = params.get("categoria") || "";
  const network = params.get("rede") || "";
  const isMarket = location.pathname === "/mercado";
  useEffect(() => {
    setSearch(params.get("q") || "");
    setPrices([
      Number(params.get("min") || 0.02),
      Number(params.get("max") || 12.3),
    ]);
  }, [params]);
  const catalog = useNfts({
    q: params.get("q") || undefined,
    category: category || undefined,
    network: network || undefined,
    min: params.get("min") || undefined,
    max: params.get("max") || undefined,
    sort,
    tab,
    page,
    limit: 9,
  });
  const categories = categoryNames.map(
    (name) => [name, catalog.data?.facets.categories[name] || 0] as const,
  );
  const networkOptions = networks.map(
    (name) => [name, catalog.data?.facets.networks[name] || 0] as const,
  );
  const pageCount = catalog.data?.pages || 0;
  const currentPage = catalog.data?.page || page;
  const visibleNfts = catalog.data?.items || [];
  function update(key: string, value: string, resetPage = true) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (resetPage) next.delete("pagina");
    setParams(next);
  }
  const setTab = (value: string) => update("aba", value);
  const setSort = (value: string) => update("ordem", value);
  const setPage = (value: number | ((previous: number) => number)) =>
    update(
      "pagina",
      String(typeof value === "function" ? value(page) : value),
      false,
    );
  function setAppliedPrices(value: number[]) {
    const next = new URLSearchParams(params);
    next.set("min", String(value[0]));
    next.set("max", String(value[1]));
    next.delete("pagina");
    setParams(next);
  }
  function filter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (next.get(key) === value) next.delete(key);
    else next.set(key, value);
    next.delete("pagina");
    setParams(next);
  }
  function searchSubmit(e: FormEvent) {
    e.preventDefault();
    const next = new URLSearchParams(params);
    if (search) next.set("q", search);
    else next.delete("q");
    next.delete("pagina");
    setParams(next);
  }
  const filters = (
    <div className="filters-inner">
      <h2>Coleções</h2>
      <div className="category-list">
        {categories.map(([name, count]) => (
          <button
            className={cn(category === name && "selected")}
            key={name}
            onClick={() => filter("categoria", name)}
          >
            <span>{name}</span>
            <span>({count})</span>
          </button>
        ))}
      </div>
      <h2>Faixa de preço</h2>
      <Slider
        min={0.02}
        max={15}
        step={0.01}
        value={prices}
        onValueChange={setPrices}
        minStepsBetweenThumbs={1}
      />
      <p className="price-range">
        Preço: {prices[0].toFixed(2).replace(".", ",")} -{" "}
        {prices[1].toFixed(2).replace(".", ",")} ETH
      </p>
      <Button
        size="sm"
        onClick={() => {
          setAppliedPrices(prices);
          setFilterOpen(false);
        }}
      >
        Aplicar
      </Button>
      <label className="mobile-sort-field">
        Ordenar NFTs
        <select
          aria-label="Ordenar NFTs no mobile"
          value={sort}
          onChange={(event) => setSort(event.target.value)}
        >
          <option value="recent">Listados recentemente</option>
          <option value="low">Menor preço</option>
          <option value="high">Maior preço</option>
        </select>
      </label>
      <h2 className="network-heading">Rede</h2>
      <div className="category-list">
        {networkOptions.map(([name, count]) => (
          <button
            className={cn(network === name && "selected")}
            key={name}
            onClick={() => filter("rede", String(name))}
          >
            <span>{name}</span>
            <span>({count})</span>
          </button>
        ))}
      </div>
      {(category || network || appliedPrices[1] !== 12.3) && (
        <button
          className="text-button reset-filters"
          onClick={() => {
            setParams({});
            setPrices([0.02, 12.3]);
            setAppliedPrices([0.02, 12.3]);
          }}
        >
          <X size={14} />
          Limpar filtros
        </button>
      )}
    </div>
  );
  const heroImages = [images.emerald, images.sage, images.ivory];
  return (
    <>
      <main className="site-width home-page">
        <div className="mobile-search">
          <form onSubmit={searchSubmit}>
            <Search size={20} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Explorar coleções"
              aria-label="Explorar coleções"
            />
          </form>
          <Button
            size="icon"
            onClick={() => setFilterOpen(true)}
            aria-label="Abrir filtros"
          >
            <SlidersHorizontal size={22} />
          </Button>
        </div>
        {!isMarket && (
          <section
            className="hero"
            aria-label="Bem-vindo à Kurio"
            data-paused={heroPaused}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") setHeroPaused(true);
            }}
            onPointerLeave={() => setHeroPaused(false)}
            onFocusCapture={() => setHeroPaused(true)}
            onBlurCapture={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                setHeroPaused(false);
            }}
          >
            <div className="hero-copy">
              <p className="eyebrow">Bem-vindo à Kurio</p>
              <h1>
                <span className="hero-desktop-title">
                  SEJA DONO DO FUTURO
                  <br />
                  DA ARTE DIGITAL
                </span>
                <span className="hero-mobile-title">
                  SEJA DONO DA
                  <br />
                  CULTURA DIGITAL
                </span>
              </h1>
              <p className="hero-description">
                <span className="desktop-only">
                  Descubra NFTs selecionados de criadores emergentes e
                  consagrados. Colecione arte digital rara, apoie artistas e
                  tenha uma parte da cultura da internet.
                </span>
                <span className="mobile-only">
                  Descubra NFTs selecionados de criadores do mundo todo.
                </span>
              </p>
              <Button asChild className="hero-button">
                <a href="#catalogo">
                  EXPLORAR <ArrowRight size={18} className="mobile-only" />
                </a>
              </Button>
            </div>
            <div className="hero-art">
              <div className="hero-image-frame">
                <img
                  key={slide}
                  className="hero-main-image"
                  src={heroImages[slide]}
                  alt="Arte digital da coleção Kurio Apes"
                  width="450"
                  height="450"
                  fetchPriority="high"
                />
              </div>
            </div>
            <div className="hero-dots" aria-label="Destaques">
              {heroImages.map((_, index) => (
                <button
                  key={index}
                  aria-label={`Ver destaque ${index + 1}`}
                  aria-pressed={slide === index}
                  className={cn(slide === index && "active")}
                  onClick={() => setSlide(index)}
                />
              ))}
            </div>
          </section>
        )}
        {isMarket && (
          <div className="listing-heading">
            <h1>Explore o mercado</h1>
            <p>Encontre a próxima peça da sua coleção.</p>
          </div>
        )}
        <section
          className="market-layout"
          id="catalogo"
          aria-label="Catálogo de NFTs"
        >
          <aside className="market-sidebar">
            <div className="filters-panel">{filters}</div>
            <Link to="/nft/violet-nomad" className="featured-nft">
              <h2>NFT EM DESTAQUE</h2>
              <h3>OFERTA LIMITADA</h3>
              <img
                src={images.sage}
                alt="Violet Nomad em destaque"
                loading="lazy"
              />
            </Link>
          </aside>
          <div className="catalog-content">
            <div className="catalog-toolbar">
              <div
                className="catalog-tabs"
                role="group"
                aria-label="Selecionar NFTs"
              >
                {[
                  ["all", "Todos os NFTs", "Todos"],
                  ["new", "Novos lançamentos", "Novos"],
                  ["hot", "Em alta", "Em alta"],
                ].map(([value, label, mobileLabel]) => (
                  <button
                    key={value}
                    aria-label={label}
                    aria-pressed={tab === value}
                    className={cn(tab === value && "active")}
                    onClick={() => {
                      setTab(value);
                    }}
                  >
                    <span className="desktop-only">{label}</span>
                    <span className="mobile-only">{mobileLabel}</span>
                  </button>
                ))}
              </div>
              <label className="sort-control">
                Ordenar por:
                <select
                  aria-label="Ordenar NFTs"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="recent">Listados recentemente</option>
                  <option value="low">Menor preço</option>
                  <option value="high">Maior preço</option>
                </select>
              </label>
            </div>
            {(category || network || params.get("q")) && (
              <div className="filter-summary">
                {[category, network, params.get("q")]
                  .filter(Boolean)
                  .join(" · ")}
                <button
                  aria-label="Limpar busca e filtros"
                  onClick={() => setParams({})}
                >
                  <X size={14} />
                </button>
              </div>
            )}
            {catalog.isPending ? (
              <CatalogSkeleton />
            ) : catalog.isError ? (
              <ErrorState
                error={catalog.error}
                retry={() => void catalog.refetch()}
              />
            ) : visibleNfts.length ? (
              <div className="nft-grid">
                {visibleNfts.map((nft) => (
                  <NftCard key={nft.id} nft={nft} />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <Search size={34} />
                <h2>Nenhum NFT encontrado</h2>
                <p>Experimente outra busca ou ajuste os filtros.</p>
                <Button variant="outline" asChild>
                  <Link to="/mercado">Explorar NFTs</Link>
                </Button>
              </div>
            )}
            {pageCount > 1 && (
              <nav className="pagination" aria-label="Paginação do catálogo">
                {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    aria-current={currentPage === p ? "page" : undefined}
                    className={cn(currentPage === p && "active")}
                    onClick={() => {
                      setPage(p);
                      document
                        .getElementById("catalogo")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    {p}
                  </button>
                ))}
                <button
                  aria-label="Próxima página"
                  disabled={currentPage === pageCount}
                  onClick={() => {
                    setPage((p) => Math.min(p + 1, pageCount));
                    document
                      .getElementById("catalogo")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <ChevronRight size={18} />
                </button>
              </nav>
            )}
          </div>
        </section>
        <>
          <section
            className="collection-banners"
            aria-label="Coleções em destaque"
          >
            {[
              [
                images.emerald,
                "Lançamentos gênesis de edição limitada",
                "Colecione edições escassas diretamente dos criadores antes da revelação pública.",
                "/mercado?categoria=Arte%20digital",
              ],
              [
                images.ivory,
                "Arte digital selecionada e muito mais",
                "Explore novos artistas, coleções verificadas e obras digitais que definem a cultura.",
                "/mercado?categoria=Arte%203D",
              ],
            ].map(([image, title, text, href]) => (
              <div className="collection-banner" key={title}>
                <img src={image} alt={title} loading="lazy" />
                <div>
                  <h2>{title}</h2>
                  <p>{text}</p>
                  <Button asChild>
                    <Link to={href}>
                      Explorar <ArrowRight size={17} />
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </section>
          <section className="journal" id="diario">
            <h2>Diário da Cunhagem</h2>
            <p>
              Histórias, guias e insights para colecionadores sobre o universo
              da propriedade digital.
            </p>
            <div className="journal-grid">
              {articles.map((item, i) => (
                <article key={item.title}>
                  <button
                    className="journal-image"
                    onClick={() => setArticle(i)}
                    aria-label={`Ler ${item.title}`}
                  >
                    <img src={item.image} alt={item.title} loading="lazy" />
                  </button>
                  <div className="journal-copy">
                    <p className="article-meta">
                      {item.date} | Leitura de {item.minutes} min
                    </p>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                    <button
                      className="text-button"
                      onClick={() => setArticle(i)}
                    >
                      Ler mais →
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      </main>
      <Footer />
      <Dialog open={filterOpen} onOpenChange={setFilterOpen}>
        <DialogContent className="filters-dialog">
          <DialogTitle className="sr-only">Filtrar NFTs</DialogTitle>
          <DialogDescription className="sr-only">
            Selecione coleção, faixa de preço e rede.
          </DialogDescription>
          {filters}
        </DialogContent>
      </Dialog>
      <Dialog
        open={article !== null}
        onOpenChange={(open) => !open && setArticle(null)}
      >
        <DialogContent className="article-dialog">
          {article !== null && (
            <>
              <img src={articles[article].image} alt="" />
              <DialogTitle>{articles[article].title}</DialogTitle>
              <DialogDescription>{articles[article].body}</DialogDescription>
              <Button onClick={() => setArticle(null)}>
                Continuar explorando
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
