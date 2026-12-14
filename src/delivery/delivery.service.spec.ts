import type { Model } from 'mongoose';
import { describe, expect, it } from 'vitest';
import { DeliveryService } from './delivery.service.js';
import type { DeliveryZone } from './schemas/delivery-zone.schema.js';

function delivery() {
  const docs = [
    {
      _id: 'zona-1',
      nome: 'Centro',
      bairros: ['Centro'],
      faixasCep: [['20040000', '20040999']],
      taxa: 8,
      pedidoMinimo: 30,
      freteGratisAcima: 100,
      previsaoMin: 40,
    },
  ];
  const model = {
    find: () => ({
      sort: () => ({ lean: () => ({ exec: async () => docs }) }),
    }),
  } as unknown as Model<DeliveryZone>;
  return new DeliveryService(model);
}

describe('Cotação de entrega', () => {
  it('calcula frete, pedido mínimo e frete grátis pelo subtotal', async () => {
    const service = delivery();
    await expect(
      service.cotar({ cep: '20040-020', subtotal: 25 }),
    ).resolves.toMatchObject({
      atendida: true,
      taxa: 8,
      faltaParaMinimo: 5,
      podeFinalizar: false,
    });
    await expect(
      service.cotar({ cep: '20040-020', subtotal: 45 }),
    ).resolves.toMatchObject({
      podeFinalizar: true,
      total: 53,
      previsaoMin: 40,
    });
    await expect(
      service.cotar({ cep: '20040-020', subtotal: 100 }),
    ).resolves.toMatchObject({
      taxa: 0,
      freteGratis: true,
      total: 100,
    });
  });

  it('rejeita CEP inválido ou fora da zona mesmo com um bairro atendido', async () => {
    const service = delivery();
    await expect(
      service.cotar({ cep: '200400200', bairro: 'Centro' }),
    ).resolves.toMatchObject({
      atendida: false,
      motivo: 'CEP inválido',
    });
    await expect(
      service.cotar({ cep: '00000-000', bairro: 'Centro' }),
    ).resolves.toMatchObject({
      atendida: false,
      podeFinalizar: false,
    });
  });
});
