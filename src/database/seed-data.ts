import type { Endereco, FormaPagamento } from '../usuarios/usuario.schema';

type UsuarioSeed = {
  nome: string;
  dataNascimento: Date;
  email: string;
  senha: string;
  telefone: string;
  endereco: Endereco;
  formaPagamento: Omit<FormaPagamento, '_id'>[];
};

export const USUARIOS_INICIAIS: UsuarioSeed[] = [
  {
    nome: 'Ana Clara Souza',
    dataNascimento: new Date('2002-05-14'),
    email: 'anaclara@email.com',
    senha: 'scrypt$16384$8$1$6b6cf2293bc8b99d94577641f37c7741$90549fdf1a43292607eae218a0876dbc22af9f58f2f1d291577efe1e35fecbd0df1e635a7a000e8a470b8ef5ea0e213c0927f2947a2721223090253746171a8c',
    telefone: '21987654321',
    endereco: {
      cep: '20040002',
      rua: 'Rua das Flores',
      numero: '120',
      complemento: 'Apartamento 201',
      bairro: 'Centro',
      cidade: 'Rio de Janeiro',
      estado: 'RJ',
    },
    formaPagamento: [
      {
        tipo: 'Cartão de crédito',
        bandeira: 'Visa',
        ultimos4: '1234',
        token: 'tok_ana001',
        padrao: true,
      },
    ],
  },
  {
    nome: 'Bruno Oliveira Lima',
    dataNascimento: new Date('1999-08-21'),
    email: 'bruno.lima@email.com',
    senha: 'scrypt$16384$8$1$b2e2057842cf130a78d9c6bf160f7f05$085353248f9965cc935d032a8704d65102468383e780bf8fef8d5f91f1dd8adf48ade70441828f28ff49823e6e3eef878176a3a521b3ddfe3895583d9fbb1497',
    telefone: '21976543210',
    endereco: {
      cep: '24020005',
      rua: 'Rua da Praia',
      numero: '45',
      complemento: 'Casa',
      bairro: 'Icaraí',
      cidade: 'Niterói',
      estado: 'RJ',
    },
    formaPagamento: [
      {
        tipo: 'Cartão de débito',
        bandeira: 'Mastercard',
        ultimos4: '5678',
        token: 'tok_bruno002',
        padrao: true,
      },
    ],
  },
  {
    nome: 'Camila Ferreira Santos',
    dataNascimento: new Date('2001-02-10'),
    email: 'camila.santos@email.com',
    senha: 'scrypt$16384$8$1$aa3477508fa42a7fc0afe9c0b18576fc$a925a6b3f5287fb52ac45b4ed0726d53e9e8deffd95653e32ba821dca81a8272d15370a45e46519dc4a9aa12b1f767e84abd135a2b35ff8b39016729e5772089',
    telefone: '21965432109',
    endereco: {
      cep: '21310010',
      rua: 'Rua das Acácias',
      numero: '88',
      complemento: 'Casa 2',
      bairro: 'Madureira',
      cidade: 'Rio de Janeiro',
      estado: 'RJ',
    },
    formaPagamento: [
      {
        tipo: 'Cartão de crédito',
        bandeira: 'Mastercard',
        ultimos4: '9012',
        token: 'tok_camila003',
        padrao: true,
      },
    ],
  },
  {
    nome: 'Daniel Costa Almeida',
    dataNascimento: new Date('1998-11-30'),
    email: 'daniel.almeida@email.com',
    senha: 'scrypt$16384$8$1$3a4d0df3e319d0f71ee42b499c1ffc6a$0d13756ade94e3804b7b6581e6d85330180b0cc82996d9d047366db14a72188fbc07d893eda56908845449349e773bcfa18d3e73c29c850435293b937e10c1bb',
    telefone: '21954321098',
    endereco: {
      cep: '22775020',
      rua: 'Avenida Central',
      numero: '300',
      complemento: 'Apartamento 302',
      bairro: 'Barra da Tijuca',
      cidade: 'Rio de Janeiro',
      estado: 'RJ',
    },
    formaPagamento: [
      {
        tipo: 'Cartão de débito',
        bandeira: 'Visa',
        ultimos4: '3456',
        token: 'tok_daniel004',
        padrao: true,
      },
    ],
  },
  {
    nome: 'Eduarda Martins Rocha',
    dataNascimento: new Date('2003-07-05'),
    email: 'eduarda.rocha@email.com',
    senha: 'scrypt$16384$8$1$bcc81a5e8642d0b9d40d92606d1922e1$2a3cf3ed4c70ae79f3637a7bd4b80a98329345d87ef3fd440d0f1c8c9d6d68946aa881385f5dae1e104e1dec229e63e12a03510e428087a6c12e5d8ccd6ccef3',
    telefone: '21943210987',
    endereco: {
      cep: '24445000',
      rua: 'Rua do Sol',
      numero: '75',
      complemento: 'Casa',
      bairro: 'Alcântara',
      cidade: 'São Gonçalo',
      estado: 'RJ',
    },
    formaPagamento: [
      {
        tipo: 'Cartão de crédito',
        bandeira: 'Visa',
        ultimos4: '7890',
        token: 'tok_eduarda005',
        padrao: true,
      },
    ],
  },
  {
    nome: 'Felipe Rodrigues Melo',
    dataNascimento: new Date('2000-04-18'),
    email: 'felipe.melo@email.com',
    senha: 'scrypt$16384$8$1$43ce3eb67951b1c0bff9a5562ee30e72$0e24a2832c5cac13bde4cd974dd0974435aefced90b3f0da2aa3031e406b31b958919af0ac9e5963abe0fe79a247bc8e12309371e34dbf5d5c045b76b9cee179',
    telefone: '21932109876',
    endereco: {
      cep: '26210000',
      rua: 'Rua das Palmeiras',
      numero: '190',
      complemento: 'Apartamento 101',
      bairro: 'Centro',
      cidade: 'Nova Iguaçu',
      estado: 'RJ',
    },
    formaPagamento: [
      {
        tipo: 'Cartão de débito',
        bandeira: 'Elo',
        ultimos4: '2468',
        token: 'tok_felipe006',
        padrao: true,
      },
    ],
  },
  {
    nome: 'Gabriela Souza Ribeiro',
    dataNascimento: new Date('2002-09-12'),
    email: 'gabrielaribeiro@email.com',
    senha: 'scrypt$16384$8$1$5166f30972106716659b1c436ac159fb$43347e9a707188b842e0384ed10f0e7816444478a4bfd5f388e81d04e1a8c1df45406b80ddbd72f13f967e911600f12de59e9fcd2ae162cc28b076511738fb5a',
    telefone: '21921098765',
    endereco: {
      cep: '25010000',
      rua: 'Rua do Comércio',
      numero: '55',
      complemento: 'Sala 4',
      bairro: 'Centro',
      cidade: 'Duque de Caxias',
      estado: 'RJ',
    },
    formaPagamento: [
      {
        tipo: 'Cartão de crédito',
        bandeira: 'Mastercard',
        ultimos4: '1357',
        token: 'tok_gabriela007',
        padrao: true,
      },
    ],
  },
  {
    nome: 'Ana Silva',
    dataNascimento: new Date('1998-05-12'),
    email: 'anasilva@email.com',
    senha: 'scrypt$16384$8$1$3c94ed193356c7dc1bfbdd0102b69da6$a3ce57e9fc428a898e373b704fdf5631daec56570cea4e155219ba12b9de26bb830ef44da2d6cdff31db99aa20eb02f5feb88dd08571b37f64bd5cc0bdba2ca2',
    telefone: '21999990001',
    endereco: {
      cep: '22010-001',
      rua: 'Rua A',
      numero: '100',
      complemento: '',
      bairro: 'Ipanema',
      cidade: 'Rio de Janeiro',
      estado: 'RJ',
    },
    formaPagamento: [
      {
        tipo: 'credito',
        bandeira: 'Visa',
        ultimos4: '1234',
        token: 'tok1',
        padrao: true,
      },
    ],
  },
  {
    nome: 'Bruno Costa',
    dataNascimento: new Date('2000-08-20'),
    email: 'brunocosta@email.com',
    senha: 'scrypt$16384$8$1$8aa8d253eb156bbb459f7c3bdbb5d1b8$f0cf8b5491b8e7e5809d499a26e345dad25adc8615be7cfbe2eacf497600c8c49195778b20d6af13e5dc75d8740e18c11ffcf2d99eeb4c942b4fd2b1b9e60421',
    telefone: '21999990002',
    endereco: {
      cep: '22020-002',
      rua: 'Rua B',
      numero: '200',
      complemento: '',
      bairro: 'Copacabana',
      cidade: 'Rio de Janeiro',
      estado: 'RJ',
    },
    formaPagamento: [
      {
        tipo: 'debito',
        bandeira: 'Mastercard',
        ultimos4: '5678',
        token: 'tok2',
        padrao: true,
      },
    ],
  },
  {
    nome: 'Carla Souza',
    dataNascimento: new Date('1999-03-15'),
    email: 'carlasouza@email.com',
    senha: 'scrypt$16384$8$1$d04a7ffdc24ce7c7716545d43387798c$b567f169b90ed50a858b2a5377e6f22a5d07c63e1a49fafbf86b8611924477a2edf406380dce7102f5493159b52371808f7dbd2a640709f0216f84b2ff166c1c',
    telefone: '21999990003',
    endereco: {
      cep: '20510-003',
      rua: 'Rua C',
      numero: '300',
      complemento: 'Apto 101',
      bairro: 'Tijuca',
      cidade: 'Rio de Janeiro',
      estado: 'RJ',
    },
    formaPagamento: [
      {
        tipo: 'credito',
        bandeira: 'Elo',
        ultimos4: '9012',
        token: 'tok3',
        padrao: true,
      },
    ],
  },
  {
    nome: 'Daniel Oliveira',
    dataNascimento: new Date('2001-11-25'),
    email: 'danieloliveira@email.com',
    senha: 'scrypt$16384$8$1$059e0d2907597e081ff6a018bbb2d36b$cd38add5a632bc7e2bfb66ddeccfdc7841ec0dea1fdb87d99c9227ca5d04fb9dd2e34c5cc24a5ac3b4b315785c8fa9a4b38f8baefd028046f1005e122c043792',
    telefone: '21999990004',
    endereco: {
      cep: '22790-004',
      rua: 'Rua D',
      numero: '400',
      complemento: '',
      bairro: 'Barra da Tijuca',
      cidade: 'Rio de Janeiro',
      estado: 'RJ',
    },
    formaPagamento: [
      {
        tipo: 'credito',
        bandeira: 'Visa',
        ultimos4: '3456',
        token: 'tok4',
        padrao: true,
      },
    ],
  },
  {
    nome: 'Eduarda Lima',
    dataNascimento: new Date('1997-06-10'),
    email: 'eduardalima@email.com',
    senha: 'scrypt$16384$8$1$beff03bb360200affc2e9ad43c1ccbeb$d7dc0467fb012312aeb6656279d5c303d50f41fcc518e70b6913e4a3362cace53504558e1fb6d4356c5b319189aff557b7e0c0029d4d1d88c6eeb22f565027d1',
    telefone: '21999990005',
    endereco: {
      cep: '21310-005',
      rua: 'Rua E',
      numero: '500',
      complemento: 'Casa 2',
      bairro: 'Madureira',
      cidade: 'Rio de Janeiro',
      estado: 'RJ',
    },
    formaPagamento: [
      {
        tipo: 'debito',
        bandeira: 'Mastercard',
        ultimos4: '7890',
        token: 'tok5',
        padrao: true,
      },
    ],
  },
  {
    nome: 'Felipe Santos',
    dataNascimento: new Date('2002-02-18'),
    email: 'felipesantos@email.com',
    senha: 'scrypt$16384$8$1$b59b095cd9a33823c7143991fe05dae6$e6d6dc8c5d4efd4804bf92b92dd26db6457bb46789c497116b75b0097ba4546ebcaa377b76d21a56c8207d43b099c385fb74ddbc214d57ba84461942f29a1d3a',
    telefone: '21999990006',
    endereco: {
      cep: '21040-006',
      rua: 'Rua F',
      numero: '600',
      complemento: '',
      bairro: 'Penha',
      cidade: 'Rio de Janeiro',
      estado: 'RJ',
    },
    formaPagamento: [
      {
        tipo: 'credito',
        bandeira: 'Amex',
        ultimos4: '2468',
        token: 'tok6',
        padrao: true,
      },
    ],
  },
  {
    nome: 'Gabriela Martins',
    dataNascimento: new Date('1998-09-07'),
    email: 'gabrielamartins@email.com',
    senha: 'scrypt$16384$8$1$19fa4e0e7a044631cc9b9ebbe57c498c$9f5427fde1c2197d9d4ae714ab9595e6ab0c70dc6b5d053f08632393311c96729084ac531feb372c86388850b30260e89ba7112d7db7486c6b8fa98af8f9c476',
    telefone: '21999990007',
    endereco: {
      cep: '20735-007',
      rua: 'Rua G',
      numero: '700',
      complemento: 'Apto 202',
      bairro: 'Méier',
      cidade: 'Rio de Janeiro',
      estado: 'RJ',
    },
    formaPagamento: [
      {
        tipo: 'credito',
        bandeira: 'Visa',
        ultimos4: '1357',
        token: 'tok7',
        padrao: true,
      },
    ],
  },
  {
    nome: 'Lucas Ferreira',
    dataNascimento: new Date('2000-12-30'),
    email: 'lucasferreira@email.com',
    senha: 'scrypt$16384$8$1$ad058dc6be72df42d307ee25e0b15e17$bf695351f1ab820493f65fbea472ed7a155e7b8ec187f83f3a77613d44fdb66fcfe99c443723eafb7434f5eca73b863c7d18f63cc25e10d6ef2a610ffcfd224e',
    telefone: '21999990008',
    endereco: {
      cep: '22250-008',
      rua: 'Rua H',
      numero: '800',
      complemento: '',
      bairro: 'Botafogo',
      cidade: 'Rio de Janeiro',
      estado: 'RJ',
    },
    formaPagamento: [
      {
        tipo: 'debito',
        bandeira: 'Elo',
        ultimos4: '8642',
        token: 'tok8',
        padrao: true,
      },
    ],
  },
];

export const ENDERECOS_HISTORICO: Record<string, Endereco> = {
  'anaclara@email.com': {
    cep: '01000000',
    rua: 'Rua das Flores',
    numero: '123',
    complemento: 'Apto 45',
    bairro: 'Centro',
    cidade: 'São Paulo',
    estado: 'SP',
  },
  'bruno.lima@email.com': {
    cep: '05410000',
    rua: 'Av. Paulista',
    numero: '1000',
    complemento: '',
    bairro: 'Bela Vista',
    cidade: 'São Paulo',
    estado: 'SP',
  },
  'camila.santos@email.com': {
    cep: '04538133',
    rua: 'Av. Brigadeiro Faria Lima',
    numero: '2000',
    complemento: 'Sala 12',
    bairro: 'Itaim Bibi',
    cidade: 'São Paulo',
    estado: 'SP',
  },
};

type ItemCompraSeed = {
  produtoId: string;
  nome: string;
  quantidade: number;
  precoUnitario: string;
  subtotal: string;
};

type HistoricoCompraSeed = {
  clienteEmail: string;
  dataCompra: string;
  status: string;
  formaPagamento: {
    tipo: string;
    bandeira?: string;
    ultimos4?: string;
    parcelas: number;
  };
  itens: ItemCompraSeed[];
  frete: string;
  desconto: string;
  valorTotal: string;
};

const item = (
  produtoId: string,
  nome: string,
  quantidade: number,
  precoUnitario: string,
  subtotal: string,
): ItemCompraSeed => ({ produtoId, nome, quantidade, precoUnitario, subtotal });

export const HISTORICO_INICIAL: HistoricoCompraSeed[] = [
  {
    clienteEmail: 'anaclara@email.com',
    dataCompra: '2026-08-05T10:15:00Z',
    status: 'entregue',
    formaPagamento: { tipo: 'cartao_credito', bandeira: 'Visa', ultimos4: '4242', parcelas: 1 },
    itens: [
      item('cappuccino', 'Cappuccino', 2, '5.00', '10.00'),
      item('pao-de-queijo', 'Pão de queijo', 4, '1.99', '7.96'),
    ],
    frete: '5.00',
    desconto: '0.00',
    valorTotal: '22.96',
  },
  {
    clienteEmail: 'bruno.lima@email.com',
    dataCompra: '2026-08-12T14:30:00Z',
    status: 'entregue',
    formaPagamento: { tipo: 'pix', parcelas: 1 },
    itens: [
      item('torta-de-morango', 'Torta de Morango', 1, '35.00', '35.00'),
      item('latte', 'Latte', 2, '4.00', '8.00'),
    ],
    frete: '6.00',
    desconto: '0.00',
    valorTotal: '49.00',
  },
  {
    clienteEmail: 'camila.santos@email.com',
    dataCompra: '2026-08-20T09:45:00Z',
    status: 'entregue',
    formaPagamento: { tipo: 'cartao_debito', bandeira: 'Elo', ultimos4: '6362', parcelas: 1 },
    itens: [
      item('misto-quente', 'Misto Quente', 2, '11.99', '23.98'),
      item('espresso', 'Espresso', 2, '5.50', '11.00'),
    ],
    frete: '5.00',
    desconto: '0.00',
    valorTotal: '39.98',
  },
  {
    clienteEmail: 'anaclara@email.com',
    dataCompra: '2026-08-28T16:20:00Z',
    status: 'entregue',
    formaPagamento: { tipo: 'pix', parcelas: 1 },
    itens: [
      item('brownie', 'Brownie', 3, '7.00', '21.00'),
      item('mocha', 'Mocha', 1, '4.00', '4.00'),
    ],
    frete: '5.00',
    desconto: '2.00',
    valorTotal: '28.00',
  },
  {
    clienteEmail: 'bruno.lima@email.com',
    dataCompra: '2026-09-02T11:00:00Z',
    status: 'entregue',
    formaPagamento: {
      tipo: 'cartao_credito',
      bandeira: 'Mastercard',
      ultimos4: '5100',
      parcelas: 2,
    },
    itens: [
      item('croissants-recheados', 'Croissants Recheados', 2, '22.00', '44.00'),
      item('latte', 'Caramel Latte', 2, '4.50', '9.00'),
    ],
    frete: '6.00',
    desconto: '0.00',
    valorTotal: '59.00',
  },
  {
    clienteEmail: 'camila.santos@email.com',
    dataCompra: '2026-09-08T13:10:00Z',
    status: 'cancelado',
    formaPagamento: { tipo: 'boleto', parcelas: 1 },
    itens: [
      item(
        'bolo-de-cenoura',
        'Bolo de Cenoura com Cobertura de Chocolate',
        2,
        '12.00',
        '24.00',
      ),
    ],
    frete: '5.00',
    desconto: '0.00',
    valorTotal: '29.00',
  },
  {
    clienteEmail: 'anaclara@email.com',
    dataCompra: '2026-09-14T17:40:00Z',
    status: 'entregue',
    formaPagamento: { tipo: 'cartao_credito', bandeira: 'Visa', ultimos4: '4242', parcelas: 1 },
    itens: [
      item('coxinha', 'Coxinha', 4, '7.00', '28.00'),
      item('pao-de-queijo', 'Pão de queijo', 6, '1.99', '11.94'),
    ],
    frete: '5.00',
    desconto: '0.00',
    valorTotal: '44.94',
  },
  {
    clienteEmail: 'bruno.lima@email.com',
    dataCompra: '2026-09-19T15:25:00Z',
    status: 'entregue',
    formaPagamento: { tipo: 'pix', parcelas: 1 },
    itens: [
      item('donuts-americanos', 'Donuts Americanos', 1, '10.00', '10.00'),
      item('brigadeiro-com-morango', 'Brigadeiro com Morango', 3, '8.00', '24.00'),
    ],
    frete: '6.00',
    desconto: '3.00',
    valorTotal: '37.00',
  },
  {
    clienteEmail: 'camila.santos@email.com',
    dataCompra: '2026-09-24T08:50:00Z',
    status: 'entregue',
    formaPagamento: { tipo: 'cartao_debito', bandeira: 'Elo', ultimos4: '6362', parcelas: 1 },
    itens: [
      item('croissants-folhados-especiais', 'Croissants e Folhados Especiais', 2, '13.00', '26.00'),
      item('cappuccino', 'Cappuccino', 2, '5.00', '10.00'),
    ],
    frete: '5.00',
    desconto: '0.00',
    valorTotal: '41.00',
  },
  {
    clienteEmail: 'anaclara@email.com',
    dataCompra: '2026-09-29T12:05:00Z',
    status: 'enviado',
    formaPagamento: {
      tipo: 'cartao_credito',
      bandeira: 'Visa',
      ultimos4: '4242',
      parcelas: 3,
    },
    itens: [
      item('torta-de-morango', 'Torta de Morango', 1, '35.00', '35.00'),
      item('brigadeiro-com-morango', 'Brigadeiro com Morango', 2, '8.00', '16.00'),
      item('donuts-americanos', 'Donuts Americanos', 1, '10.00', '10.00'),
    ],
    frete: '0.00',
    desconto: '5.00',
    valorTotal: '56.00',
  },
  {
    clienteEmail: 'bruno.lima@email.com',
    dataCompra: '2026-10-02T10:35:00Z',
    status: 'entregue',
    formaPagamento: { tipo: 'pix', parcelas: 1 },
    itens: [
      item('latte', 'Latte', 3, '4.00', '12.00'),
      item('misto-quente', 'Misto Quente', 2, '11.99', '23.98'),
    ],
    frete: '6.00',
    desconto: '0.00',
    valorTotal: '41.98',
  },
  {
    clienteEmail: 'camila.santos@email.com',
    dataCompra: '2026-10-05T14:55:00Z',
    status: 'enviado',
    formaPagamento: { tipo: 'cartao_debito', bandeira: 'Elo', ultimos4: '6362', parcelas: 1 },
    itens: [
      item(
        'bolo-de-cenoura',
        'Bolo de Cenoura com Cobertura de Chocolate',
        1,
        '12.00',
        '12.00',
      ),
      item('mocha', 'Mocha', 2, '4.00', '8.00'),
      item('brownie', 'Brownie', 1, '7.00', '7.00'),
    ],
    frete: '5.00',
    desconto: '0.00',
    valorTotal: '32.00',
  },
  {
    clienteEmail: 'anaclara@email.com',
    dataCompra: '2026-10-08T09:20:00Z',
    status: 'pago',
    formaPagamento: { tipo: 'pix', parcelas: 1 },
    itens: [
      item('espresso', 'Espresso', 2, '5.50', '11.00'),
      item('croissants-recheados', 'Croissants Recheados', 1, '22.00', '22.00'),
    ],
    frete: '5.00',
    desconto: '1.50',
    valorTotal: '36.50',
  },
  {
    clienteEmail: 'bruno.lima@email.com',
    dataCompra: '2026-10-11T18:00:00Z',
    status: 'pago',
    formaPagamento: {
      tipo: 'cartao_credito',
      bandeira: 'Mastercard',
      ultimos4: '5100',
      parcelas: 1,
    },
    itens: [
      item('coxinha', 'Coxinha', 2, '7.00', '14.00'),
      item('pao-de-queijo', 'Pão de queijo', 5, '1.99', '9.95'),
      item('latte', 'Caramel Latte', 1, '4.50', '4.50'),
    ],
    frete: '6.00',
    desconto: '0.00',
    valorTotal: '34.45',
  },
  {
    clienteEmail: 'camila.santos@email.com',
    dataCompra: '2026-10-13T08:30:00Z',
    status: 'pendente',
    formaPagamento: { tipo: 'boleto', parcelas: 1 },
    itens: [
      item('donuts-americanos', 'Donuts Americanos', 2, '10.00', '20.00'),
      item('torta-de-morango', 'Torta de Morango', 1, '35.00', '35.00'),
    ],
    frete: '5.00',
    desconto: '5.00',
    valorTotal: '55.00',
  },
];
