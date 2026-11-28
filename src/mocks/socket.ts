import { ws } from "msw";
import { toSocketIo } from "@mswjs/socket.io-binding";
import { db, userFromToken } from "./database";
import { subscribe } from "./events";

const socket = ws.link(/\/realtime\/socket\.io\//);
export const socketHandler = socket.addEventListener(
  "connection",
  (connection) => {
    const token = connection.client.url.searchParams.get("token");
    const identity = token ? userFromToken(token, false)?.id : undefined;
    if (!db().control.connected) {
      connection.client.close(1012, "Conexão interrompida");
      return;
    }
    const io = toSocketIo(connection);
    const close = () =>
      connection.client.close(1012, "Conexão interrompida na simulação");
    const unsubscribe = subscribe((event) => {
      if (!db().control.connected) return;
      if (token && userFromToken(token, false)?.id !== identity) {
        close();
        return;
      }
      if (
        event.type === "order.updated" &&
        (!identity || event.data.userId !== identity)
      )
        return;
      io.client.emit(event.type, event.data);
    });
    const heartbeat = setInterval(() => {
      if (!db().control.connected) close();
      else connection.client.send("2");
    }, 15_000);
    const control = () => {
      if (!db().control.connected) close();
    };
    window.addEventListener("kurio:mock-control", control);
    connection.client.addEventListener("close", () => {
      unsubscribe();
      clearInterval(heartbeat);
      window.removeEventListener("kurio:mock-control", control);
    });
    io.client.on("session.check", () => {
      if (token && !userFromToken(token, false)) close();
    });
  },
);
