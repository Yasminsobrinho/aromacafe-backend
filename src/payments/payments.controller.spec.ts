import { describe, expect, it, vi } from 'vitest';
import { PaymentsController } from './payments.controller.js';
import type { PaymentsService } from './payments.service.js';

describe('Webhook de pagamentos', () => {
  it('encaminha ao serviço apenas os dados usados para verificar a assinatura', async () => {
    const processarWebhook = vi.fn().mockResolvedValue({ recebido: true });
    const controller = new PaymentsController({
      processarWebhook,
    } as unknown as PaymentsService);
    await expect(
      controller.receberWebhook('assinatura', 'requisicao', 'order'),
    ).resolves.toEqual({
      recebido: true,
    });
    expect(processarWebhook).toHaveBeenCalledWith({
      assinatura: 'assinatura',
      requestId: 'requisicao',
      dataId: 'order',
    });
  });
});
