# Aroma Café Backend

API em NestJS com MongoDB para o catálogo do frontend Aroma Café.

## Executar localmente

1. Copie `.env.example` para `.env`.
2. Inicie o MongoDB local com `docker compose up -d mongodb`.
3. Execute `npm install` e `npm run start:dev`.

Na primeira inicialização, o backend cria as coleções `usuarios`, `produtos` e `historicoCompras`. Uma carga idempotente insere os 15 usuários fictícios e 15 compras de exemplo do material fornecido. As senhas dos exemplos são armazenadas com hash scrypt, e os `_id` de usuários, pagamentos, produtos e compras são gerados pelo MongoDB/Mongoose.

O catálogo mantém os 25 itens do frontend como fonte principal, mesclados com os produtos adicionais do material sem duplicar os nomes existentes. A coleção inclui estoque e disponibilidade; valores de estoque da carga são dados demonstrativos e devem ser ajustados para a operação real. A carga não sobrescreve produtos, usuários ou compras existentes.

O padrão de conexão é `mongodb://127.0.0.1:27017/aromacafe`. Para outro ambiente, configure `MONGODB_URI`. `PORT` define a porta HTTP; `FRONTEND_URL` define as origens CORS permitidas (separe várias origens por vírgula); `SWAGGER_PATH` define o caminho da documentação. Em produção, use uma URI protegida e credenciais próprias.

## Catálogo

- `GET /api/menu?categoria=salgados&busca=pao` e `GET /api/menu/:id`
- `GET /api/produtos?categoria=doces&busca=bolo` e `GET /api/produtos/:id`
- `GET /api/foods` e `GET /api/foods/:categoria`
- `GET /api/drinks`
- `GET /api/health`

Categorias aceitas nos filtros são `salgados`, `doces` e `bebidas`. Os endpoints `/api/foods*` e `/api/drinks` retornam `{ total, data }`; menu e produtos retornam itens ou listas diretamente. A interface Swagger fica em `/docs` (configurável por `SWAGGER_PATH`) e o JSON OpenAPI em `/docs-json`.

O Angular usa `src/app/core/services/api-url.ts` como base de URL do backend. No desenvolvimento, o valor padrão é `http://localhost:3000/api`; altere-o para o endereço do backend no ambiente de destino.

## Modelo de dados

- `usuarios`: dados de cadastro, endereço, senha com hash e formas de pagamento com token e apenas os últimos quatro dígitos do cartão. Índice único no e-mail.
- `produtos`: identificador estável para a API, nome, categoria, preço, descrição, estoque e disponibilidade. Índices para categoria e disponibilidade.
- `historicoCompras`: referência ao usuário e aos produtos, cópias do nome e preço no momento da compra, endereço e pagamento usados na entrega e valores monetários BSON `Decimal128`. Índice por cliente e data decrescente.

Os 15 usuários e as 15 compras são dados fictícios apenas para desenvolvimento. Tokens e dados de cartão são exemplos, não credenciais de pagamento válidas.

## Divisão do backend para sete pessoas

| Pessoa | Responsabilidade |
| --- | --- |
| 1 — Integração e arquitetura | Contratos HTTP, configuração do NestJS, CORS e integração entre frontend e módulos. |
| 2 — Usuários e autenticação | Cadastro, login, perfis, autorização e recuperação de conta. |
| 3 — Catálogo e estoque | Produtos, categorias, preços e disponibilidade. Catálogo MongoDB e carga inicial implementados. |
| 4 — Carrinho e pedidos | Persistência do carrinho, checkout e ciclo de vida dos pedidos. |
| 5 — Pagamentos | Integração com provedor, confirmação e tratamento idempotente. |
| 6 — Entrega e atendimento | Endereços, opções de entrega, acompanhamento e notificações. |
| 7 — Administração e qualidade | Rotas administrativas, testes de integração, automação, documentação e operação do banco. |

Os schemas e dados iniciais de usuários, produtos e histórico de compras estão implementados. As APIs de cadastro/login e operações de pedidos, pagamentos, entrega e administração ainda não fazem parte deste backend.

## Validar

```bash
npm test -- --runInBand
npm run build
```
