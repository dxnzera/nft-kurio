import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
async function start() {
  if (import.meta.env.VITE_ENABLE_MOCKS !== "false") {
    const { worker } = await import("./mocks/browser");
    await worker.start({
      quiet: true,
      onUnhandledRequest(request, print) {
        if (new URL(request.url).pathname.startsWith("/api/")) print.error();
      },
    });
    document.documentElement.dataset.mocks = "ready";
  }
  const { App } = await import("./app");
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
void start().catch((error) => {
  document.getElementById("root")!.textContent =
    "Não foi possível iniciar a aplicação. Atualize a página para tentar novamente.";
  console.error(error);
});
