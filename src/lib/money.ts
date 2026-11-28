import Decimal from "decimal.js";
Decimal.set({ precision: 48, rounding: Decimal.ROUND_HALF_UP });
export function decimal(value: string | number) {
  return new Decimal(value);
}
export function eth(value: string | number, minimumDigits = 2) {
  const number = new Decimal(value || "0");
  return (
    number.toFixed(Math.max(minimumDigits, number.decimalPlaces())) + " ETH"
  );
}
