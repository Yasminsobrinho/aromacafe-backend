import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// Resposta do checkout: o Angular mostra estes dados na tela de confirmação
export class PedidoCriadoDto {
  @ApiProperty({ example: 10001 })
  numero: number;

  @ApiProperty({ example: 20, description: 'subtotal - desconto + taxaEntrega' })
  total: number;

  @ApiProperty({ example: 0 })
  desconto: number;

  @ApiProperty({ example: 14 })
  subtotal: number;

  @ApiProperty({ example: 6, description: '0 na retirada ou com frete grátis' })
  taxaEntrega: number;

  @ApiPropertyOptional({ example: 35, description: 'Previsão em minutos' })
  previsaoMinutos?: number;

  @ApiProperty({ example: 'AC-7K2M9Q', description: 'Usado em GET /pedidos/acompanhar/:codigo' })
  codigoAcompanhamento: string;

  @ApiProperty({ description: 'Chave privada para consultar os dados de entrega. Disponível apenas na criação do pedido.' })
  chaveResumo: string;
}
