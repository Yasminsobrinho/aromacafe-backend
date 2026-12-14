# Contrato das APIs — AromaCafé

Este documento é o acordo entre o backend (NestJS) e o frontend (Angular).
A versão navegável fica no Swagger: `http://localhost:3000/docs`.

## Padrões gerais

| Item | Regra |
|---|---|
| Prefixo | Todas as rotas começam com `/api` |
| Formato | JSON (`Content-Type: application/json`) |
| Listas | Sempre `{ "total": number, "data": [...] }` |
| Identificador | Campo `id` (texto), nunca `_id` |
| Erros | Padrão do Nest: `{ "statusCode": 400, "message": "...", "error": "Bad Request" }` |
| Códigos | 200 leitura, 201 criação, 204 remoção sem corpo, 400 dados inválidos, 401 sem login, 403 sem permissão, 404 não encontrado |
| Validação | Campos fora do contrato são recusados (400) |
| Autenticação | Header `Authorization: Bearer <token>` nas rotas protegidas |
| CORS | Origem liberada: variável `FRONTEND_URL` (padrão `http://localhost:4200`) |
| Dados de cartão | NUNCA enviar número, validade ou CVV ao backend |

## Variáveis de ambiente (`.env`)

| Variável | Exemplo | Uso |
|---|---|---|
| `PORT` | `3000` | Porta da API |
| `MONGODB_URI` | `mongodb+srv://USUARIO:SENHA@aromacafe.uxuya1r.mongodb.net/aromacafe` | Conexão com o MongoDB Atlas (obrigatória) |
| `FRONTEND_URL` | `http://localhost:4200` | Origem permitida no CORS |
| `JWT_SECRET` | `um-segredo-grande` | Chave que assina os tokens de login (obrigatória; o mesmo valor para toda a equipe) |
| `JWT_EXPIRES_IN_SECONDS` | `604800` | Validade do token em segundos (padrão: 7 dias) |

O `.env` nunca vai para o Git. Use o `.env.example` como modelo.

## Endpoints definidos (contrato fechado)

### Health

| Método | Rota | Resposta |
|---|---|---|
| GET | `/api/health` | 200 `{ "status": "ok" }` |

### Foods (o Angular já consome)

| Método | Rota | Resposta |
|---|---|---|
| GET | `/api/foods` | 200 `{ total, data: [Food] }` |
| GET | `/api/foods/:categoria` | 200 `{ total, data: [Food] }`; 404 se não houver itens |

`:categoria` aceita `salgados` ou `doces`.

Campos de Food:

| Campo | Tipo | Exemplo |
|---|---|---|
| `id` | texto | `"664f1c2e8a1b2c3d4e5f6a7b"` |
| `categoria` | `salgados` ou `doces` | `"doces"` |
| `nome` | texto | `"Brownie"` |
| `descricao` | texto | `"Chocolate com nozes"` |
| `preco` | número | `7` |
| `precoAntigo` | texto ou vazio | `"16,99"` |
| `imagem` | texto (arquivo na pasta `public` do Angular) | `"brownie.jpg"` |

### Drinks (o Angular já consome)

| Método | Rota | Resposta |
|---|---|---|
| GET | `/api/drinks` | 200 `{ total, data: [Drink] }` |

Campos de Drink (em inglês porque o `cardapio.ts` do Angular lê assim):

| Campo | Tipo | Exemplo |
|---|---|---|
| `id` | texto | `"664f1c2e8a1b2c3d4e5f6a7c"` |
| `name` | texto | `"Latte"` |
| `type` | `hot` ou `cold` | `"hot"` |
| `price` | número | `4` |
| `description` | texto (opcional) | `"Café com leite vaporizado"` |
| `image` | texto (opcional) | `"lattedebaunilha.jpg"` |

### Pedidos (checkout)

| Método | Rota | Resposta |
|---|---|---|
| POST | `/api/pedidos` | 201 com `numero`, `subtotal`, `desconto`, `taxaEntrega`, `total`, `previsaoMinutos` e `codigoAcompanhamento`; 422 se não puder entregar |

Campos enviados no corpo:

| Campo | Tipo | Obrigatório | Exemplo |
|---|---|---|---|
| `nome` | texto (mín. 3) | sim | `"Maria Silva"` |
| `email` | e-mail | sim | `"maria@email.com"` |
| `telefone` | texto (mín. 10) | sim | `"21999998888"` |
| `tipoEntrega` | `entrega` ou `retirada` | não, padrão `entrega` | `"entrega"` |
| `cep` | texto com 8 dígitos | na entrega | `"20040-020"` |
| `endereco` | texto (mín. 3) | na entrega | `"Av. Rio Branco"` |
| `numero` | texto | na entrega | `"100"` |
| `bairro` | texto (mín. 3) | na entrega | `"Centro"` |
| `complemento` | texto | não | `"Apto 12"` |
| `formaPagamento` | `Cartão`, `Dinheiro` ou `Pix` | sim | `"Pix"` |
| `tipoCartao` | `credito` ou `debito` | não | `"credito"` |
| `valorTroco` | número | não | `50` |
| `cupom` | texto | não | `"AROMA10"` |
| `itens` | lista de `{ produtoId, tipo, quantidade }` (mín. 1 item) | sim | `[{ "produtoId": "507f1f77bcf86cd799439011", "tipo": "food", "quantidade": 2 }]` |

O servidor recalcula os preços, o cupom e a taxa de entrega. O pedido mínimo e o frete grátis usam o subtotal após o desconto.

### Pagamentos, entrega e acompanhamento

| Método e rota | Comportamento |
|---|---|
| `POST /api/payments` | Recebe `numeroPedido` e `codigoAcompanhamento`. Para cartão, envia também `token`, `paymentMethodId`, `paymentTypeId` e `installments` a partir do Brick. Para pedir outra cobrança após uma recusa ou expiração, envie `tentativaAnterior` com o número da tentativa encerrada. |
| `POST /api/payments/webhook` | Recebe eventos de Orders do Mercado Pago. Valida a assinatura e consulta a cobrança no provedor antes de aplicar o resultado ao pedido. |
| `GET /api/delivery/quote?cep=20040-020&subtotal=45.50` | Informa cobertura, frete, mínimo, previsão e `podeFinalizar`. A consulta apenas por bairro é uma estimativa. A entrega exige CEP. |
| `POST /api/delivery/zones` | Cadastra uma zona com taxas, mínimo, previsão e faixas de CEP. Exige token de administrador. |
| `GET /api/pedidos/acompanhar/:codigo` | Informa pagamento, status, previsão e histórico do pedido. |
| `PATCH /api/pedidos/acompanhar/:codigo/whatsapp` | Salva a preferência do cliente para esse pedido. Envie `{ "receberWhatsApp": true }` ou `false` nesse campo. |
| `PATCH /api/pedidos/:numero/status` | Atualiza o andamento e enfileira as notificações do cliente. Envie `{ "status": "preparando" }`. Exige token de administrador. |
| `GET /api/notifications?status=falhou` | Consulta a fila de notificações. Exige token de administrador. |

Configure o Access Token e o segredo do webhook no backend e a chave pública correspondente em `src/environments/` do frontend. No painel do Mercado Pago, selecione notificações de **Orders** e aponte para o endereço HTTPS público de `/api/payments/webhook`. O frontend tokeniza o cartão com o Brick e o banco registra identificadores da cobrança, tipo de cartão e resultado.

Em homologação, use as credenciais da aba **Teste** da mesma aplicação. No teste de Pix, preencha o nome do comprador no checkout com `APRO`. Esse nome é enviado ao provedor no campo `payer.first_name` para que o Mercado Pago simule a aprovação após criar a cobrança. Para cartão, use os cartões de teste listados no painel. [Teste de Pix](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-orders/integration-test/pix) · [Teste de cartão](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-orders/integration-test/cards)

Cadastre as faixas de CEP da loja. Para também aceitar bairros confirmados pelo ViaCEP fora das faixas cadastradas, informe `DELIVERY_CITY` e `DELIVERY_STATE`.

As atualizações são exibidas na tela de acompanhamento. A mesma tela permite salvar a preferência de WhatsApp por pedido. O e-mail e o WhatsApp ficam desativados no ambiente atual, inclusive quando o cliente marca a opção.

Para demonstrar o envio real, crie um aplicativo com WhatsApp na Meta, use o número de envio de teste e adicione seu celular à lista de destinatários de teste. Preencha `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN` e `WHATSAPP_TEST_RECIPIENT` com o telefone de teste com DDI e DDD. Defina `NOTIFY_WHATSAPP_PROVIDER=meta`. Envie antes uma mensagem do seu celular ao remetente de teste para abrir a janela de atendimento. Nesse modo o serviço envia o texto de status só ao número de teste autorizado. [API oficial do WhatsApp](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview)

Para clientes reais, deixe `WHATSAPP_TEST_RECIPIENT` vazio e configure na Meta um modelo de utilidade aprovado em português do Brasil. Use `WHATSAPP_TEMPLATE_NAME=aroma_status_pedido` e `WHATSAPP_TEMPLATE_LANGUAGE=pt_BR`, ou os valores do modelo cadastrado. O corpo usa três parâmetros posicionais, nesta ordem.

```text
Aroma Café. Pedido #{{1}}. Status: {{2}}. Seu código de acompanhamento é {{3}}. Veja o andamento no site do Aroma Café.
```

Em desenvolvimento, o proxy do Angular direciona `/api` para o Nest. Na publicação, direcione `/api/*` para o Nest no proxy reverso, inclusive as rotas de catálogo para que o checkout receba os IDs dos produtos do banco.

### Autenticação

| Método | Rota | Proteção | Resposta |
|---|---|---|---|
| POST | `/api/auth/register` (também `/api/auth/cadastro`) | pública | 201 `{ token, usuario }`; 400 dados inválidos; 409 e-mail já cadastrado |
| POST | `/api/auth/login` | pública | 200 `{ token, usuario }`; 400 dados inválidos; 401 e-mail ou senha inválidos |

Corpo do cadastro:

| Campo | Tipo | Obrigatório | Exemplo |
|---|---|---|---|
| `nome` | texto (mín. 3) | sim | `"Maria Silva"` |
| `email` | e-mail | sim | `"maria@email.com"` |
| `senha` | texto (mín. 6, máx. 72) | sim | `"minhasenha123"` |
| `telefone` | texto (mín. 10) | não | `"21999998888"` |

Corpo do login: `email` e `senha`, ambos obrigatórios.

Resposta do cadastro e do login:

```json
{
  "token": "eyJhbGciOi...",
  "usuario": { "id": "664f1c2e8a1b2c3d4e5f6a7b", "nome": "Maria Silva", "email": "maria@email.com", "role": "user" }
}
```

Sobre o token:

- Enviar em `Authorization: Bearer <token>` nas rotas protegidas.
- Validade em segundos pela variável `JWT_EXPIRES_IN_SECONDS` (padrão: 7 dias).
- Dentro dele vão `sub` (id do usuário), `email` e `role`.
- `role` é `user` ou `admin`. O cadastro sempre cria `user` e não aceita o campo `role` (400).
- Para proteger uma rota, use `@UseGuards(AuthGuard)` (de `src/auth/auth.guard.js`). O usuário logado fica em `req.user`.

### Usuários

| Método | Rota | Proteção | Resposta |
|---|---|---|---|
| GET | `/api/users/me` (também `/api/usuarios/me`) | token | 200 perfil; 401 sem token ou token inválido |
| PATCH | `/api/users/me` | token | 200 perfil atualizado; 400 dados inválidos; 401 sem token |

Campos do usuário na resposta: `id`, `nome`, `email`, `role`, `telefone`, `cep`, `endereco`, `numero`, `bairro`, `complemento`, `createdAt`, `updatedAt`. A senha nunca é devolvida.

Campos aceitos no PATCH (todos opcionais): `nome` (mín. 3), `telefone` (mín. 10), `cep`, `endereco` (mín. 3), `numero`, `bairro` (mín. 3), `complemento`. E-mail, senha e role não podem ser alterados por essa rota (400).

## Endpoints propostos (a definir por cada responsável)

Cada responsável detalha os campos no Swagger do próprio módulo e atualiza este arquivo.

| Responsável | Método e rota | Descrição |
|---|---|---|
| 1. Autenticação | POST `/api/auth/google` | Login com token do Google |
| 1. Autenticação | POST `/api/auth/apple` | Login com token da Apple |
| 1. Autenticação | DELETE `/api/users/me` | Exclui a conta do usuário logado |
| 2. Administração | POST `/api/admin/login` | Login do administrador |
| 2. Administração | POST, PATCH, DELETE `/api/foods` e `/api/drinks` | Gerenciar cardápio (admin) |
| 2. Administração | GET `/api/admin/resumo` | Números do painel |
| 3. Pedidos | GET `/api/pedidos/meus` | Histórico do usuário |
| 3. Pedidos | GET `/api/pedidos/:numero` | Detalhe de um pedido |
| 3. Pedidos | GET `/api/pedidos` | Todos os pedidos (admin) |
| 3. Pedidos | POST `/api/cupons/validar` | Valida cupom de desconto |
| 4. Avaliações e contatos | GET, POST `/api/avaliacoes` | Lista e cria avaliações |
| 4. Avaliações e contatos | POST `/api/contatos` | Mensagem de contato |
| 5. Uploads | POST `/api/uploads/avatar` | PNG, GIF ou MP4 até 20 MB |
| 5. Uploads | POST `/api/uploads/produto` | Imagem de produto (admin) |
| 6. Infraestrutura | GET `/api/destaques` | "Nossos Favoritos" com selos |
| 6. Infraestrutura | GET `/api/cep/:cep` | Consulta de CEP (proxy do ViaCEP) |

## Regras para a equipe

1. Cada pessoa mexe só na pasta do seu módulo em `src/`.
2. Só a coordenação edita `main.ts` e `app.module.ts`: cada pessoa envia a linha de `import` do seu módulo.
3. Todo controller usa `@ApiTags`, `@ApiOperation` e `@ApiOkResponse` (ou equivalente) para aparecer no Swagger.
4. Imports locais terminam em `.js` (projeto ESM).
5. Alterou o contrato? Atualize este arquivo e avise o frontend antes de mergear.
