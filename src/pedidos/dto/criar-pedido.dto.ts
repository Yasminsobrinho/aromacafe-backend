
import { ApiProperty } from '@nestjs/swagger';

export class ItemPedidoDto {
  @ApiProperty({
    example: 'espresso',
    description: 'ID público do produto cadastrado no catálogo',
  })
  produtoId!: string;

  @ApiProperty({
    example: 2,
    minimum: 1,
    description: 'Quantidade desejada',
  })
  quantidade!: number;
}

export class CriarPedidoDto {
  @ApiProperty({
    type: [ItemPedidoDto],
    description: 'Produtos e quantidades do carrinho',
  })
  itens!: ItemPedidoDto[];

  @ApiProperty({
    example: 'pix',
    description: 'Forma de pagamento escolhida',
  })
  formaPagamento!: {
    tipo: string;
    bandeira?: string;
    ultimos4?: string;
    parcelas?: number;
  };

  @ApiProperty({
    example: {
      cep: '23000-000',
      rua: 'Rua das Flores',
      numero: '100',
      complemento: 'Casa 2',
      bairro: 'Centro',
      cidade: 'Rio de Janeiro',
      estado: 'RJ',
    },
  })
  enderecoEntrega!: {
    cep: string;
    rua: string;
    numero: string;
    complemento?: string;
    bairro: string;
    cidade: string;
    estado: string;
  };
}
