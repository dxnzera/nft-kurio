import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import type {
  Cart,
  Catalog,
  ConnectionState,
  Nft,
  Order,
  RealtimeEvent,
} from "./contracts";
import { sessionToken } from "./client";

export function useRealtime(
  owner: string,
  userId: string | undefined,
  notify: (message: string) => void,
) {
  const client = useQueryClient();
  const [connection, setConnection] = useState<ConnectionState>("connecting");
  const token = sessionToken();
  const notifyRef = useRef(notify);
  notifyRef.current = notify;
  useEffect(() => {
    const versions = new Map<string, number>();
    const socket = io(window.location.origin, {
      path: "/realtime/socket.io",
      transports: ["websocket"],
      query: token ? { token } : {},
      reconnectionDelay: 300,
      reconnectionDelayMax: 1200,
      timeout: 3000,
    });
    socket.on("connect", () => {
      setConnection("connected");
      socket.emit("session.check");
      void client.invalidateQueries({ queryKey: ["nfts"] });
      void client.invalidateQueries({ queryKey: ["nft"] });
      void client.invalidateQueries({ queryKey: ["cart", owner] });
      if (userId)
        void client.invalidateQueries({ queryKey: ["private", userId] });
    });
    socket.on("disconnect", () => setConnection("disconnected"));
    socket.on("connect_error", () => setConnection("disconnected"));
    socket.on("nft.updated", (event: RealtimeEvent<Nft>) => {
      const detail = client.getQueryData<Nft>(["nft", event.resourceId]);
      const listVersions = client
        .getQueriesData<Catalog>({ queryKey: ["nfts"] })
        .map(
          ([, data]) =>
            data?.items.find((item) => item.id === event.resourceId)?.version ||
            0,
        );
      const current = Math.max(
        versions.get(`nft:${event.resourceId}`) || 0,
        detail?.version || 0,
        ...listVersions,
      );
      if (event.version <= current) return;
      versions.set(`nft:${event.resourceId}`, event.version);
      if (detail) client.setQueryData(["nft", event.resourceId], event.payload);
      client.setQueriesData<Catalog>({ queryKey: ["nfts"] }, (old) =>
        old
          ? {
              ...old,
              items: old.items.map((nft) =>
                nft.id === event.resourceId ? event.payload : nft,
              ),
            }
          : old,
      );
      const cart = client.getQueryData<Cart>(["cart", owner]);
      if (
        cart?.items.some((item) => item.id === event.resourceId) &&
        !window.location.pathname.startsWith("/pedido/")
      )
        notifyRef.current(
          "Preço ou disponibilidade de um NFT do carrinho mudou. Revise sua cotação.",
        );
      void client.invalidateQueries({ queryKey: ["nfts"] });
      void client.invalidateQueries({ queryKey: ["cart", owner] });
    });
    socket.on("order.updated", (event: RealtimeEvent<Order>) => {
      if (!userId || event.userId !== userId) return;
      const key = ["private", userId, "order", event.resourceId];
      const old = client.getQueryData<Order>(key);
      if (
        event.version <=
        Math.max(
          old?.version || 0,
          versions.get(`order:${event.resourceId}`) || 0,
        )
      )
        return;
      if (
        old &&
        old.status !== "pending" &&
        old.status !== event.payload.status
      )
        return;
      versions.set(`order:${event.resourceId}`, event.version);
      client.setQueryData(key, event.payload);
      void client.invalidateQueries({
        queryKey: ["private", userId, "orders"],
      });
      void client.invalidateQueries({ queryKey: ["cart", owner] });
      if (
        event.payload.status !== "pending" &&
        window.location.pathname !== `/pedido/${event.resourceId}`
      )
        notifyRef.current(
          event.payload.status === "confirmed"
            ? "Pedido confirmado. Sua coleção foi atualizada."
            : "O pagamento foi recusado. Seus itens continuam no carrinho.",
        );
    });
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [client, owner, userId, token]);
  return connection;
}
