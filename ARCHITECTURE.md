# Arquitetura

## Camadas

- `src/api`: contratos do transporte, cliente Axios, opções TanStack Query e sincronização Socket.IO.
- `src/mocks`: fixtures e estado da API simulada, handlers MSW e binding do protocolo Socket.IO.
- `src/lib`: navegação, formatação decimal, validação e contexto de operações da interface.
- `src/components`: elementos de interface compartilhados e componentes shadcn/Radix adaptados.
- `src/pages`: composição dos fluxos. As páginas não importam fixtures nem selecionam respostas fictícias.
- `tests`: contratos REST e testes E2E/visuais.

TanStack Router é responsável por rotas, histórico, parâmetros de busca e proteção dos fluxos privados. O adaptador de links em `src/lib/router.tsx` concentra a navegação do design system; não há React Router na aplicação.

## REST

Todas as chamadas passam pelo Axios. Os handlers MSW atendem `/api`, tanto durante o desenvolvimento como no build de demonstração. ETH trafega como string decimal. Quantidades e versões são inteiros.

Erros seguem `{ code, message, fields?, quote?, orderId? }`. Códigos HTTP usados: 400/422 para entrada inválida, 401 para sessão inválida, 403 para falta de permissão, 404 para recurso inexistente, 409 para conflito e 503 para falha transitória.

| Método e recurso               | Entrada                                                                     | Saída                                                  |
| ------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------ |
| `POST /auth/register`          | `username, email, password`                                                 | Usuário, token e expiração; 409 em conflito.           |
| `POST /auth/login`             | `identifier, password`                                                      | Usuário, token e expiração.                            |
| `GET /session`                 | Bearer token                                                                | Sessão ou 401.                                         |
| `POST /auth/logout`            | Bearer token                                                                | 204; invalida a sessão.                                |
| `GET /nfts`                    | `q, category, network, min, max, sort, tab, page, limit, ids`               | Itens, total, páginas e facetas.                       |
| `GET /nfts/:id`                | Identificador                                                               | NFT, preço decimal, edições, disponibilidade e versão. |
| `GET /favorites`               | Sessão                                                                      | NFTs favoritos do usuário.                             |
| `PUT/DELETE /favorites/:id`    | Sessão e NFT                                                                | 204.                                                   |
| `GET /cart`                    | Sessão ou `X-Guest-Id`                                                      | Itens, versão e cotação corrente.                      |
| `POST /cart/items`             | `id, edition, quantity`                                                     | Carrinho atualizado.                                   |
| `PATCH /cart/items/:key`       | `quantity`                                                                  | Carrinho atualizado.                                   |
| `DELETE /cart/items/:key`      | Chave NFT/edição                                                            | Carrinho atualizado.                                   |
| `PUT /cart/coupon`             | `code`; vazio remove                                                        | Carrinho e cotação atualizados.                        |
| `POST /quotes`                 | Sessão ou visitante                                                         | Cotação revalidada, validade e fingerprint.            |
| `POST /orders`                 | `quoteId, fingerprint, walletId, provider, note?`; header `Idempotency-Key` | Pedido pendente ou recuperação do pedido existente.    |
| `GET /orders`                  | Sessão                                                                      | Pedidos do usuário.                                    |
| `GET /orders/:id`              | Sessão e identificador                                                      | Estado e snapshot do pedido; 403 para outro usuário.   |
| `GET/PUT /profile`             | Sessão; dados do perfil                                                     | Perfil atual ou atualizado.                            |
| `PUT /profile/password`        | `currentPassword, newPassword`                                              | 204 ou erro de validação.                              |
| `GET/POST /wallets`            | Sessão; dados da carteira                                                   | Lista ou carteira criada.                              |
| `PUT /wallets/:id`             | Dados da carteira                                                           | Carteira atualizada.                                   |
| `POST /wallets/:id/connection` | `outcome`: connect/refuse/disconnect                                        | Conexão simulada ou recusa.                            |

`Nft` possui `id, name, token, price, image, images, category, network, edition, editions, rating, reviewCount, reviews, version`. Cada edição possui identificador e disponibilidade. Um item do carrinho tem chave estável por NFT e edição, quantidade, snapshot visual do NFT, preço unitário e total da linha.

A cotação inclui os itens, subtotal, desconto, taxa, total, cupom, problemas de estoque, validade e fingerprint. A chave e o fingerprint devem corresponder à cotação atual para criar o pedido. A validação do servidor continua obrigatória mesmo quando a interface já apresenta uma alteração.

## Sessão e privacidade

O token opaco da simulação é persistido para permitir refresh. A API simulada armazena sessões com validade de 30 minutos. Senhas são comparadas por digest SHA-256 com salt estável por conta e não são gravadas em claro. Esse mecanismo serve exclusivamente ao backend simulado; não é uma recomendação de autenticação para produção.

As rotas de checkout, perfil, carteiras, favoritos e pedidos consultam a sessão no `beforeLoad`. Login e cadastro abertos diretamente levam ao início após autenticar. Quando o acesso parte de uma rota protegida, a URL de retorno é preservada para retomar aquele fluxo. Retornos externos são rejeitados e usam o início como destino seguro.

O cache privado usa `['private', userId, recurso]`. O carrinho usa `['cart', userIdOuVisitante]`. Logout, expiração e troca de conta cancelam consultas, removem caches privados e encerram subscriptions do socket anterior. Uma resposta 401 de uma solicitação de sessão antiga não pode encerrar a sessão de outro usuário.

O banco dos mocks permanece no localStorage como backend de demonstração, com usuários separados por identificador. Isso permite refresh e cenários reproduzíveis sem um serviço externo; não representa armazenamento seguro de dados reais.

## Carrinho, cotação e pedidos

O carrinho do visitante é incorporado à conta no login. A identidade de um item é NFT + edição. Estoque é validado nas mutations e novamente antes de criar o pedido. Valores são calculados com Decimal.js no backend simulado e enviados como strings.

A chave de idempotência e o corpo da tentativa são guardados antes do envio. Após timeout, a mesma tentativa é recuperada com a mesma chave. Reutilizar a chave com outro corpo retorna 409.

Pedidos seguem `pending → confirmed` ou `pending → refused`. Estados finais são terminais. O prazo de liquidação fica persistido no backend simulado; consultas após refresh reconciliam pedidos cujo prazo já terminou.

O recibo contém o snapshot completo de itens, preços, desconto, taxa, total, rede e referência da transação. Não consulta o catálogo para recalcular uma compra concluída. Na confirmação, são descontadas do carrinho apenas as quantidades incluídas naquele pedido. Uma recusa preserva os itens.

## Cache, concorrência e retries

Consultas têm stale time de 30 segundos, garbage collection de cinco minutos e uma nova tentativa para falhas de conexão ou HTTP 5xx. A sessão usa stale time de 15 segundos e não repete autenticação automaticamente. Mutations não são repetidas automaticamente.

TanStack Query passa AbortSignal ao Axios. A chave do catálogo inclui todos os parâmetros da consulta, separando respostas de buscas diferentes. Busca, filtros, ordenação, abas e paginação ficam na URL; alterar filtros reinicia a página.

Favoritos usam atualização otimista: consulta anterior é cancelada, o estado é atualizado, e uma falha restaura o snapshot anterior. Após a mutation, a consulta é invalidada para reconciliar com a API.

Carrinho, perfil, carteiras e pedidos são atualizados/invalidados após suas mutations. Pedidos pendentes têm consulta periódica como recuperação adicional; o Socket.IO continua sendo o transporte primário de atualização.

## Socket.IO

O cliente usa `socket.io-client` com transporte WebSocket em `/realtime/socket.io`, namespace padrão e eventos JSON. MSW intercepta a conexão e `@mswjs/socket.io-binding` codifica e decodifica os frames Engine.IO/Socket.IO. Heartbeats são mantidos enquanto a conexão simulada está ativa. Não há substituição por chamadas diretas ao cache.

| Evento          | Payload                                           | Efeito                                                      |
| --------------- | ------------------------------------------------- | ----------------------------------------------------------- |
| `nft.updated`   | `id, resourceId, version, payload: Nft`           | Atualiza catálogo/detalhe e invalida a cotação do carrinho. |
| `order.updated` | `id, userId, resourceId, version, payload: Order` | Atualiza pedido e invalida histórico/carrinho.              |

Cada recurso mantém a maior versão já aplicada. Duplicatas e versões antigas são descartadas. Pedidos terminais não voltam para pendente. Eventos de outro usuário são ignorados.

Ao reconectar, os recursos ativos são reconciliados com REST. Listeners e a conexão são descartados no encerramento da sessão ou do componente. Os controles de simulação alteram o backend e emitem pelo binding; não acessam o cache TanStack Query.

Limitações do binding utilizado: o mock usa o namespace padrão e mensagens de texto; não exercita polling HTTP, namespaces adicionais, anexos binários ou acknowledgements. A aplicação usa apenas o subconjunto suportado. Duas abas têm caches React independentes; os controles devem ser disparados no mesmo contexto de interceptação do teste para observar imediatamente o evento simulado.

## Cenários

`/__mock/reset` restaura integralmente um cenário. `GET/PATCH /__mock/control` consulta e altera latência, prazo de pagamento, conexão e modo de falha. `POST /__mock/events` aplica mudanças de NFT, expiração ou eventos duplicados/antigos. Esses endpoints existem apenas na camada MSW, ativada por configuração.

Os testes possuem um contexto de navegador e banco limpos por cenário. Latência, prazo e disparo de eventos são explícitos. Baselines visuais usam dados fixos e movimento reduzido. O relógio real é usado nos testes de liquidação; seus prazos são definidos pelos testes, sem depender de datas de calendário.

## Interface e assets

O destaque alterna as três artes a cada seis segundos com zoom suave. Os pontos permitem seleção manual; hover/foco pausam a reprodução e a preferência por movimento reduzido desativa a animação e a troca automática. No carrinho, o botão de menos remove a edição ao chegar a zero; no detalhe, o mínimo continua em uma unidade.

Por ajuste solicitado na interface, o banner usa apenas a arte principal, sem miniatura sobreposta. As opções Todos, Novos e Em alta são botões arredondados; o selecionado tem fundo de destaque e os demais ficam em tom discreto.

A composição mobile é própria: navegação inferior persistente, recorte transparente do botão central, catálogo em duas colunas e autenticação em tela inteira. Inputs mobile têm pelo menos 16 px para evitar zoom automático, preservando zoom manual. A seção, os filtros e a posição horizontal do menu do usuário são restaurados por conta.

Os indicadores de carrossel têm alvos de 24 px e espaçamento maior que o frame para facilitar o toque e a navegação por teclado; o tamanho dos pontos visuais é preservado.

Diálogos usam Radix para trapping de foco, Escape e fechamento externo; o foco anterior é restaurado sem scroll. Erros de formulário são associados aos campos, atualizações são anunciadas e skeletons respeitam movimento reduzido.

O arquivo Figma não ficou acessível pela integração durante a implementação inicial. As quatro artes foram extraídas dos PNGs fornecidos; os tamanhos dessas exportações limitam a resolução disponível. Os frames mostram variações/repetições das mesmas artes, preservadas na galeria. A fonte Roboto Mono é local e sua licença acompanha a distribuição.

Criadores e Minha coleção são extensões solicitadas para a interface. Conteúdos editoriais e outras ações auxiliares são identificados como demonstração ou indisponíveis; não simulam integrações externas concluídas.

## Build, auditoria e hospedagem

`dist` é gerado pelo Vite e não deve ser editado. Fontes importadas do código recebem nomes com hash; apenas os arquivos de origem em `src/assets/fonts` são mantidos. O worker MSW deve continuar acessível na raiz da versão publicada.

Os relatórios HTML/JSON são saídas das ferramentas e ficam fora da árvore versionada de código. A última execução foi preservada na Release de validação indicada no README. As configurações, os testes e as baselines visuais permanecem no repositório, permitindo gerar novos relatórios localmente.

O recibo usa altura do conteúdo, espaçamentos compactos e uma região de itens com rolagem para pedidos maiores; não impõe a altura fixa do frame original. O resultado é anunciado na própria confirmação, evitando toast sobre as ações.

A hospedagem estática usa fallback para `index.html`, preservando acesso direto e refresh. O build padrão habilita mocks; definir `VITE_ENABLE_MOCKS=false` muda para uma API fornecida externamente.

As auditorias Lighthouse registram versões, plataforma, cenários, configuração de throttling e três resultados por combinação início/detalhe × mobile/desktop. O resumo apresenta medianas de Performance, Accessibility, Best Practices, SEO, LCP, CLS e TBT. Os testes visuais não são usados para simplificar o conteúdo auditado. O Tailwind gera os utilitários e estilos compartilhados de botões, inputs e sliders; a composição específica de cada frame permanece no CSS do projeto. A busca de classes é limitada a `src`, evitando que relatórios de testes alterem o build.
