import type { Nft, Order, RealtimeEvent } from "../api/contracts";
export type MockEvent =
  | { type: "nft.updated"; data: RealtimeEvent<Nft> }
  | { type: "order.updated"; data: RealtimeEvent<Order> };
const listeners = new Set<(event: MockEvent) => void>();
export function emit(event: MockEvent) {
  for (const listener of listeners) listener(event);
}
export function subscribe(listener: (event: MockEvent) => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
