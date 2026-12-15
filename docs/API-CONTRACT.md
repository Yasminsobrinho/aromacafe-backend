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

### Produtos (administração do catálogo e estoque)

Rotas só para administradores. Exigem `Authorization: Bearer <token>` de um usuário com `role: "admin"`: sem token a resposta é 401, e com token de usuário comum é 403. Comidas e bebidas são criadas pela mesma rota, e a `categoria` decide onde o produto é salvo.

| Método | Rota | Resposta |
|---|---|---|
| POST | `/api/produtos` | 201 produto criado; 400 dados inválidos; 401; 403; 409 já existe produto com esse nome |
| PATCH | `/api/produtos/:id` | 200 produto atualizado; 400 dados ou id inválidos; 401; 403; 404 não encontrado; 409 nome repetido |
| DELETE | `/api/produtos/:id` | 204 sem corpo; 400 id inválido; 401; 403; 404 não encontrado |

Corpo do POST:

| Campo | Tipo | Obrigatório | Exemplo |
|---|---|---|---|
| `categoria` | `salgados` ou `doces` (comida); `quente` ou `gelada` (bebida) | sim | `"doces"` |
| `nome` | texto (máx. 80) | sim | `"Brownie"` |
| `descricao` | texto (máx. 300) | sim | `"Chocolate com nozes"` |
| `preco` | número maior que 0, até 2 casas decimais | sim | `7.9` |
| `imagem` | texto | sim | `"brownie.jpg"` |
| `precoAntigo` | texto, só para comidas | não | `"16,99"` |
| `estoque` | inteiro maior ou igual a 0 (padrão 0) | não | `5` |
| `disponivel` | verdadeiro ou falso | não | `true` |

No PATCH todos os campos são opcionais, e a `categoria` não pode ser alterada (400).

Regras:

- Estoque 0 deixa o produto indisponível (`disponivel: false`) automaticamente. Enviar `disponivel: true` com estoque 0 devolve 400.
- Sem informar `estoque`, o produto nasce com estoque 0 e, portanto, indisponível.
- O nome não pode repetir entre as comidas, nem entre as bebidas (não diferencia maiúsculas e acentos).
- `precoAntigo` só vale para comidas (400 em bebidas).
- O DELETE apaga de vez. Para esconder um produto do cardápio, use PATCH com `disponivel: false`.

Resposta (mesma estrutura para comida e bebida; só a comida tem `precoAntigo`):

```json
{
  "id": "664f1c2e8a1b2c3d4e5f6a7b",
  "categoria": "doces",
  "nome": "Brownie",
  "descricao": "Chocolate com nozes",
  "preco": 7.9,
  "precoAntigo": "",
  "imagem": "brownie.jpg",
  "estoque": 5,
  "disponivel": true
}
```

Atenção: a resposta de uma bebida usa `nome`, `descricao`, `preco` e `imagem`, diferente do `GET /api/drinks` (`name`, `description`, `price`, `image`). A categoria vem como `quente` ou `gelada` (no GET, o campo `type` vem como `hot` ou `cold`).


### Pedidos (checkout)

| Método | Rota | Resposta |
|---|---|---|
| POST | `/api/pedidos` | 201 `{ numero, total, desconto }`; 400 se inválido |

Campos enviados no corpo:

| Campo | Tipo | Obrigatório | Exemplo |
|---|---|---|---|
| `nome` | texto (mín. 3) | sim | `"Maria Silva"` |
| `email` | e-mail | sim | `"maria@email.com"` |
| `telefone` | texto (mín. 10) | sim | `"21999998888"` |
| `cep` | texto | não | `"20040-020"` |
| `endereco` | texto (mín. 3) | sim | `"Av. Rio Branco"` |
| `numero` | texto | sim | `"100"` |
| `bairro` | texto (mín. 3) | sim | `"Centro"` |
| `complemento` | texto | não | `"Apto 12"` |
| `formaPagamento` | `Cartão`, `Dinheiro` ou `Pix` | sim | `"Pix"` |
| `tipoCartao` | `credito` ou `debito` | não | `"credito"` |
| `valorTroco` | número | não | `50` |
| `desconto` | número | não | `0` |
| `itens` | lista de `{ nome, preco, quantidade }` (mín. 1 item) | sim | `[{ "nome": "Brownie", "preco": 7, "quantidade": 2 }]` |

O total é recalculado no servidor a partir dos itens.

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
| 2. Administração | POST, PATCH, DELETE `/api/produtos` | Gerenciar catálogo e estoque (admin); ver seção Produtos |
| 2. Administração | GET `/api/admin/resumo` | Números do painel |
| 3. Pedidos | GET `/api/pedidos/meus` | Histórico do usuário |
| 3. Pedidos | GET `/api/pedidos/:numero` | Detalhe de um pedido |
| 3. Pedidos | GET `/api/pedidos` | Todos os pedidos (admin) |
| 3. Pedidos | PATCH `/api/pedidos/:numero/status` | Atualiza status (admin) |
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
