import { Link } from "../lib/router";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { CartSkeleton, ErrorState } from "./data-state";
import { useStore } from "../lib/store";
import { eth } from "../lib/utils";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "./ui/dialog";
import { QuantityControl } from "./quantity-control";

export function CartPreview({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const {
    cart,
    setQuantity,
    subtotal,
    discount,
    fee,
    total,
    cartLoading,
    cartError,
    refetchCart,
    cartBusy,
  } = useStore();
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="cart-preview" id="cart-preview">
        <div className="cart-preview-heading">
          <span className="cart-preview-icon">
            <ShoppingBag size={23} />
          </span>
          <div>
            <DialogTitle>Seu carrinho</DialogTitle>
            <DialogDescription>
              {count
                ? `${count} ${count === 1 ? "edição selecionada" : "edições selecionadas"} para sua coleção.`
                : "Sua próxima coleção começa com uma descoberta."}
            </DialogDescription>
          </div>
        </div>
        {cartLoading ? (
          <CartSkeleton />
        ) : cartError ? (
          <ErrorState error={cartError} retry={() => void refetchCart()} />
        ) : cart.length ? (
          <>
            <div className="cart-preview-list">
              {cart.map((item) => {
                const nft = item.nft;
                return (
                  <article
                    className="cart-preview-item"
                    key={item.key}
                    aria-label={nft.name}
                  >
                    <Link
                      to={`/nft/${nft.id}`}
                      onClick={() => onOpenChange(false)}
                    >
                      <img
                        src={nft.image}
                        alt={nft.name}
                        width="80"
                        height="80"
                      />
                    </Link>
                    <div className="cart-preview-item-info">
                      <Link
                        to={`/nft/${nft.id}`}
                        onClick={() => onOpenChange(false)}
                      >
                        <h3>{nft.name}</h3>
                      </Link>
                      <p>Edição: {item.edition || nft.edition}</p>
                      <QuantityControl
                        minimum={0}
                        quantity={item.quantity}
                        onChange={(quantity) => setQuantity(item.key, quantity)}
                        small
                        maximum={item.available}
                        disabled={cartBusy}
                      />
                    </div>
                    <div className="cart-preview-item-total">
                      <strong>{eth(item.lineTotal)}</strong>
                      <button
                        aria-label={`Remover ${nft.name} do carrinho`}
                        onClick={() => setQuantity(item.key, 0)}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            <dl className="cart-preview-totals">
              <div>
                <dt>Subtotal</dt>
                <dd>{eth(subtotal)}</dd>
              </div>
              {discount !== "0" && (
                <div>
                  <dt>Desconto</dt>
                  <dd>−{eth(discount, 3)}</dd>
                </div>
              )}
              <div>
                <dt>Taxa de rede estimada</dt>
                <dd>{eth(fee, 3)}</dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd>{eth(total, 3)}</dd>
              </div>
            </dl>
            <Button asChild className="cart-preview-checkout">
              <Link to="/carrinho" onClick={() => onOpenChange(false)}>
                Revisar e finalizar <ArrowRight size={18} />
              </Link>
            </Button>
            <button
              className="cart-preview-continue text-button"
              onClick={() => onOpenChange(false)}
            >
              Continuar explorando
            </button>
          </>
        ) : (
          <div className="empty-state">
            <ShoppingBag size={38} />
            <h3>Seu carrinho está vazio.</h3>
            <p>Encontre uma obra que mereça fazer parte da sua coleção.</p>
            <Button asChild>
              <Link to="/mercado" onClick={() => onOpenChange(false)}>
                Explorar NFTs
              </Link>
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
