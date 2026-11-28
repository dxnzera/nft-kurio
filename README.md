# Kurio

[Deploy na Vercel](https://nft-kurio.vercel.app) · [Repositório](https://github.com/dxnzera/nft-kurio)

Marketplace de NFTs em React e TypeScript. A aplicação usa REST e Socket.IO simulados na camada de rede; não realiza pagamentos nem operações em uma blockchain pública.

## Executar

Requisitos: Node.js 22.19+ ou 24+, npm e um navegador com Service Workers. Os testes e relatórios desta entrega são executados com as versões fixadas no lockfile.

```sh
npm ci
npm run dev:mocks
```

Abra `http://127.0.0.1:5173`. Para testes em outro dispositivo, use HTTPS local: Service Workers não funcionam em um endereço HTTP comum da rede local.

| Conta                  | Usuário / e-mail             | Senha fictícia |
| ---------------------- | ---------------------------- | -------------- |
| Colecionador principal | `admin` / `admin@kurio.test` | `admin`        |
| Segundo colecionador   | `nova` / `nova@example.com`  | `Kurio2026!`   |

O carrinho inicial do visitante contém quatro obras para facilitar a avaliação. Ele é incorporado à conta no login. Novas contas são criadas pela tela de cadastro. Login e cadastro levam ao início por padrão; acessos a partir de uma rota protegida retornam ao fluxo solicitado, como o checkout. Perfil, carteiras, favoritos e pedidos são isolados por usuário.

## Configuração

Copie `.env.example` para `.env` se precisar alterar os valores padrão.

| Variável            | Padrão | Uso                                                                    |
| ------------------- | ------ | ---------------------------------------------------------------------- |
| `VITE_ENABLE_MOCKS` | `true` | Ativa MSW e o transporte simulado, inclusive no build de demonstração. |
| `VITE_API_URL`      | `/api` | Base do cliente Axios.                                                 |

Desativar os mocks exige fornecer uma API com os contratos descritos em [ARCHITECTURE.md](ARCHITECTURE.md). Não é necessário configurar serviços externos para avaliar o projeto.

## Comandos

```sh
npm run dev
npm run dev:mocks
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
npx playwright install chromium
npm run test:e2e
npm run test:visual
npm run audit
```

`npm test` executa testes de contratos e consistência através de Axios e MSW. Os testes E2E usam Chromium em 1440 e 390 pixels. A regressão visual também cobre 768 pixels. Ao executar os testes, o relatório Playwright é gerado em `reports/playwright/index.html`; screenshots e traces de falhas ficam em `reports/test-results`. Os relatórios gerados são ignorados pelo Git; os testes, as baselines e as configurações continuam versionados.

Para atualizar uma baseline visual após revisar a alteração:

```sh
npm run test:visual -- --update-snapshots
```

Para executar os testes contra um preview ou deploy, use `PLAYWRIGHT_BASE_URL=https://endereco-da-aplicacao npm run test:e2e`. Sem essa variável, o Playwright inicia ou reutiliza o Vite local. As baselines ficam em `tests/e2e/__screenshots__`.

As fontes têm uma única origem em `src/assets/fonts`; o Vite gera arquivos com hash em `dist/assets`. `dist` é saída de compilação ignorada pelo Git, não uma segunda cópia do código-fonte. Imagens e o Service Worker ficam em `public`.

## Cenários reproduzíveis

Abra `/cenarios`. Escolha uma condição e use **Restaurar cenário**. A ação encerra a sessão e restaura catálogo, usuários, carteiras, carrinhos, favoritos e pedidos. As condições padrão são 90 ms de latência e 900 ms para a liquidação simulada.

| Cenário                             | Como verificar                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------------ |
| `success`                           | Descoberta, login, carrinho, conexão de carteira, compra e recibo confirmado.                    |
| `empty`                             | Catálogo sem resultados.                                                                         |
| `slow`                              | Skeletons durante respostas de 1400 ms.                                                          |
| `out-of-order`                      | Buscas curtas são mais lentas; consultas antigas não substituem a busca atual.                   |
| `offline`                           | Falha de rede. Use Restaurar rede para recuperar e tente novamente.                              |
| `server-error`                      | HTTP 503 nas consultas de dados, com feedback e retry.                                           |
| `expired-session`                   | A primeira operação privada expira a sessão; login retoma a rota anterior.                       |
| `forbidden`                         | HTTP 403 nos recursos privados.                                                                  |
| `signup-conflict`                   | Cadastro retorna conflito.                                                                       |
| `validation-error`                  | Salvar perfil retorna erro associado ao campo.                                                   |
| `invalid-coupon` / `expired-coupon` | Aplicação de cupom recusada. `EXPIRADO` também reproduz expiração no cenário padrão.             |
| `price-changed` / `sold-out`        | Revalidar o checkout altera o primeiro NFT e exige revisão.                                      |
| `order-timeout`                     | O primeiro envio cria o pedido e atrasa a resposta; recuperar reutiliza a chave de idempotência. |
| `payment-refused`                   | Pedido termina recusado e preserva o carrinho.                                                   |
| `favorite-error`                    | A primeira mutation falha; o favorito otimista sofre rollback e pode ser tentado novamente.      |
| `wallet-refused`                    | A tentativa de conexão da carteira é recusada.                                                   |

No carrinho, `KURIO10` aplica 10% de desconto antes da taxa de rede. O cupom pode ser removido. Endereço fictício para cadastrar uma carteira Ethereum ou Polygon: `0x1234567890123456789012345678901234567890`.

### Tempo real

Os testes de tempo real usam os endpoints de controle na mesma aba do checkout. Para reproduzi-los, execute `npm run test:e2e -- --grep "Socket.IO|reconecta"`. A página `/cenarios` permite inspecionar e restaurar as condições da simulação; nenhum controle escreve diretamente no cache da interface.

Os testes E2E disparam mudanças por `/api/__mock/events`; o backend simulado atualiza o estado REST e emite eventos pelo WebSocket interceptado. O cliente `socket.io-client` recebe esses eventos. Duplicatas e versões antigas são descartadas. Interromper a conexão durante um pedido pendente e recarregar a página preserva o identificador do pedido.

## Entrega e auditoria

O arquivo `vercel.json` configura o fallback de rotas e o build. Para publicar, importe o repositório na Vercel ou execute `vercel --prod` com sua conta autenticada.

O build de demonstração mantém MSW ativo. O servidor de hospedagem precisa servir `index.html` nas rotas da aplicação e disponibilizar `mockServiceWorker.js` na raiz, via HTTPS. Configurações de hospedagem e auditoria acompanham o código.

Para reproduzir a auditoria, mantenha o preview em um terminal:

```sh
npm run build
npm run preview -- --port 4173
```

Em outro terminal:

```sh
npm run audit
```

`AUDIT_URL` permite alterar a origem auditada; o padrão é `http://127.0.0.1:4173`. Evite executar testes de navegador simultaneamente à auditoria para não disputar CPU.

As auditorias usam o cenário padrão, com imagens, fontes, REST e Socket.IO ativos. O comando de auditoria executa três medições por página e perfil e produz relatórios HTML/JSON e uma síntese com medianas, LCP, CLS e TBT em `reports/lighthouse`.

Veja [ARCHITECTURE.md](ARCHITECTURE.md) para contratos, política de sessão, cache, idempotência, limitações da simulação e decisões de interface.

## Validação da entrega

Última execução registrada: instalação limpa com `npm ci`, typecheck, lint, 17 testes de contratos e build aprovados. Playwright: 61 testes aprovados, incluindo as 12 baselines; um teste específico de navegação mobile é ignorado no projeto desktop. Os relatórios HTML/JSON estão disponíveis na [Release de validação](https://github.com/dxnzera/nft-kurio/releases/tag/validacao-2026-11-27).

Medianas de três medições por página/perfil com Lighthouse 13.6.0 e Chromium 159, em macOS arm64 / Apple M2 Pro / Node 26.5.0:

| Página / perfil   | Performance | Acessibilidade | Boas práticas | SEO | LCP (s) |    CLS | TBT (ms) |
| ----------------- | ----------: | -------------: | ------------: | --: | ------: | -----: | -------: |
| Início / mobile   |          92 |            100 |           100 | 100 |   3.318 | 0.0000 |     48.5 |
| Início / desktop  |         100 |            100 |           100 | 100 |   0.731 | 0.0001 |        0 |
| Detalhe / mobile  |          93 |            100 |           100 | 100 |   3.187 | 0.0000 |     73.5 |
| Detalhe / desktop |         100 |            100 |           100 | 100 |   0.667 | 0.0182 |        0 |

Todas as metas do enunciado foram atingidas. [Baixe os relatórios da validação](https://github.com/dxnzera/nft-kurio/releases/download/validacao-2026-11-27/kurio-relatorios-validacao-2026-11-27.zip) para consultar as condições, versões, medições individuais e os arquivos HTML/JSON. O ZIP inclui `reports/lighthouse/summary.json` e `reports/playwright/index.html`. A configuração reproduzível permanece em `scripts/lighthouse.config.mjs`.
