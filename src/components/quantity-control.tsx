import { Minus, Plus } from "lucide-react";
import { cn } from "../lib/utils";

export function QuantityControl({
  quantity,
  onChange,
  minimum = 1,
  maximum = 99,
  small = false,
  disabled = false,
}: {
  quantity: number;
  onChange: (quantity: number) => void;
  minimum?: number;
  maximum?: number;
  small?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className={cn("quantity-control", small && "quantity-small")}>
      <button
        type="button"
        onClick={() => onChange(quantity - 1)}
        disabled={disabled || quantity <= minimum}
        aria-label="Diminuir quantidade"
      >
        <Minus size={small ? 14 : 21} />
      </button>
      <span aria-live="polite">{quantity}</span>
      <button
        type="button"
        onClick={() => onChange(quantity + 1)}
        disabled={disabled || quantity >= maximum}
        aria-label="Aumentar quantidade"
      >
        <Plus size={small ? 14 : 21} />
      </button>
    </div>
  );
}
