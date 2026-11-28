import type { Nft } from "../api/contracts";
import type { Order } from "./store";

export type Acquisition = { order: Order; quantity: number };
export type OwnedWork = {
  key: string;
  nft: Nft;
  edition: string;
  quantity: number;
  acquiredAt: string;
  acquisitions: Acquisition[];
};

export function collectOwnedWorks(orders: Order[]): OwnedWork[] {
  const owned = new Map<string, OwnedWork>();
  for (const order of orders) {
    if (order.status !== "confirmed") continue;
    for (const item of order.items) {
      const nft = item.nft;
      if (!nft || item.quantity <= 0) continue;
      const edition = item.edition || nft.edition;
      const key = `${nft.id}:${edition}`;
      const existing = owned.get(key);
      if (existing) {
        existing.quantity += item.quantity;
        existing.acquisitions.push({ order, quantity: item.quantity });
        if (
          new Date(order.date).getTime() >
          new Date(existing.acquiredAt).getTime()
        )
          existing.acquiredAt = order.date;
      } else {
        owned.set(key, {
          key,
          nft,
          edition,
          quantity: item.quantity,
          acquiredAt: order.date,
          acquisitions: [{ order, quantity: item.quantity }],
        });
      }
    }
  }
  return [...owned.values()]
    .map((work) => ({
      ...work,
      acquisitions: work.acquisitions.sort(
        (a, b) =>
          new Date(b.order.date).getTime() - new Date(a.order.date).getTime(),
      ),
    }))
    .sort(
      (a, b) =>
        new Date(b.acquiredAt).getTime() - new Date(a.acquiredAt).getTime(),
    );
}
