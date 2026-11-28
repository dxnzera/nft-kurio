import { AlertCircle, RefreshCw } from "lucide-react";
import { errorBody } from "../api/client";
import { Button } from "./ui/button";
import { cn } from "../lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden="true" />;
}
export function CatalogSkeleton() {
  return (
    <div
      role="status"
      aria-label="Carregando NFTs"
      className="nft-grid catalog-skeleton"
    >
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i}>
          <Skeleton className="skeleton-art" />
          <Skeleton className="skeleton-line" />
          <Skeleton className="skeleton-price" />
        </div>
      ))}
    </div>
  );
}
export function DetailSkeleton() {
  return (
    <main
      className="site-width detail-skeleton"
      role="status"
      aria-label="Carregando NFT"
    >
      <Skeleton className="skeleton-art" />
      <div>
        <Skeleton className="skeleton-line" />
        <Skeleton className="skeleton-line" />
        <Skeleton className="skeleton-art" />
      </div>
    </main>
  );
}
export function CartSkeleton() {
  return (
    <div
      className="cart-skeleton"
      role="status"
      aria-label="Carregando carrinho"
    >
      <div>
        {[1, 2, 3].map((i) => (
          <Skeleton className="skeleton-cart-row" key={i} />
        ))}
      </div>
      <Skeleton className="skeleton-summary" />
    </div>
  );
}
export function FormSkeleton() {
  return (
    <div role="status" aria-label="Carregando dados" className="form-skeleton">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton className="skeleton-input" key={i} />
      ))}
    </div>
  );
}
export function ErrorState({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <div className="empty-state error-state" role="alert">
      <AlertCircle size={32} />
      <h2>Não foi possível carregar.</h2>
      <p>{errorBody(error).message}</p>
      <Button variant="outline" onClick={retry}>
        <RefreshCw size={16} />
        Tentar novamente
      </Button>
    </div>
  );
}
export function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p className="form-error" id={id}>
      {message}
    </p>
  ) : null;
}
