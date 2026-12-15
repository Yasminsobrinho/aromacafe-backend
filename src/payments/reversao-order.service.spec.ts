import { ConfigService } from '@nestjs/config';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ReversaoOrderService } from './reversao-order.service.js';

describe('Reversão de cobrança', () => {
  const service = new ReversaoOrderService(new ConfigService({ MERCADO_PAGO_ACCESS_TOKEN: 'fixture-local' }));
  const order = { id: 'ORD-1', total_amount: '45.00' };
  afterEach(() => vi.unstubAllGlobals());

  it('estorna o valor integral e reaproveita o status confirmado na repetição', async () => {
    const estornada = { ...order, status: 'processed', status_detail: 'refunded' };
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ ...order, status: 'processed', status_detail: 'accredited' }))
      .mockResolvedValueOnce(Response.json(estornada))
      .mockResolvedValueOnce(Response.json(estornada));
    vi.stubGlobal('fetch', fetch);

    await expect(service.reverter(order.id, 45, 'chave-teste')).resolves.toBe('estornado');
    await expect(service.reverter(order.id, 45, 'chave-teste')).resolves.toBe('estornado');
    const chamadasPost = fetch.mock.calls.filter(([, opcoes]) => opcoes.method === 'POST');
    expect(chamadasPost).toHaveLength(1);
    expect(chamadasPost[0]).toEqual([
      'https://api.mercadopago.com/v1/orders/ORD-1/refund',
      expect.objectContaining({ headers: expect.objectContaining({ 'X-Idempotency-Key': 'chave-teste-refund' }) }),
    ]);
    expect(chamadasPost[0][1].body).toBeUndefined();
  });

  it('cancela a cobrança pendente sem chamar o estorno', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ ...order, status: 'action_required' }))
      .mockResolvedValueOnce(Response.json({ id: order.id, status: 'canceled' }));
    vi.stubGlobal('fetch', fetch);

    await expect(service.reverter(order.id, 45, 'chave-teste')).resolves.toBe('cancelado');
    expect(fetch.mock.calls.filter(([, opcoes]) => opcoes.method === 'POST').map(([url]) => url))
      .toEqual(['https://api.mercadopago.com/v1/orders/ORD-1/cancel']);
  });
});
