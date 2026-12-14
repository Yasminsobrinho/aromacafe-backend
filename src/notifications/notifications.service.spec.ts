import type { Model } from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NotificationsService } from './notifications.service.js';
import type { Notificacao } from './schemas/notificacao.schema.js';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('Notificações por e-mail', () => {
  it('enfileira somente e-mail quando o WhatsApp está desativado', async () => {
    vi.stubEnv('NOTIFY_EMAIL_PROVIDER', 'console');
    vi.stubEnv('NOTIFY_WHATSAPP_PROVIDER', 'off');
    vi.stubEnv('NOTIFY_STAFF_PHONE', '21999999999');
    const updateOne = vi.fn().mockReturnValue({ exec: async () => ({}) });
    const service = new NotificationsService({
      updateOne,
    } as unknown as Model<Notificacao>);

    await service.enfileirar(
      {
        numero: 10001,
        total: 30,
        tipoEntrega: 'retirada',
        cliente: {
          nome: 'Cliente de teste',
          email: 'teste@example.com',
          telefone: '21988888888',
        },
      },
      'recebido',
    );

    expect(updateOne).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        pedidoNumero: 10001,
        canal: 'email',
        evento: 'recebido',
      }),
      {
        $setOnInsert: expect.objectContaining({
          destinatario: 'teste@example.com',
        }),
      },
      { upsert: true },
    );
  });

  it('ignora os registros antigos de WhatsApp na fila quando o canal está desativado', async () => {
    vi.stubEnv('NOTIFY_EMAIL_PROVIDER', 'console');
    vi.stubEnv('NOTIFY_WHATSAPP_PROVIDER', 'off');
    const find = vi.fn().mockReturnValue({
      sort: () => ({ limit: () => ({ exec: async () => [] }) }),
    });
    const service = new NotificationsService({
      find,
    } as unknown as Model<Notificacao>);

    await service.processarFila();

    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({ $or: [{ canal: 'email' }] }),
    );
  });
});

describe('Notificações por WhatsApp', () => {
  it('só enfileira para o cliente que autorizou o canal no pedido', async () => {
    vi.stubEnv('NOTIFY_EMAIL_PROVIDER', 'off');
    vi.stubEnv('NOTIFY_WHATSAPP_PROVIDER', 'console');
    vi.stubEnv('NOTIFY_STAFF_PHONE', '');
    const updateOne = vi.fn().mockReturnValue({ exec: async () => ({}) });
    const service = new NotificationsService({
      updateOne,
    } as unknown as Model<Notificacao>);
    const pedido = {
      numero: 10001,
      total: 30,
      tipoEntrega: 'retirada',
      codigoAcompanhamento: 'AC-ABCDEF',
      cliente: {
        nome: 'Cliente de teste',
        email: 'teste@example.com',
        telefone: '55988888888',
      },
    };

    await service.enfileirar(pedido, 'recebido');
    expect(updateOne).not.toHaveBeenCalled();
    await service.enfileirar(
      { ...pedido, cliente: { ...pedido.cliente, receberWhatsApp: true } },
      'recebido',
    );
    expect(updateOne).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ canal: 'whatsapp', evento: 'recebido' }),
      {
        $setOnInsert: expect.objectContaining({
          destinatario: '5555988888888',
          whatsappAutorizado: true,
        }),
      },
      { upsert: true },
    );
  });

  it.each([
    [
      '',
      {
        type: 'template',
        template: {
          name: 'aroma_status_pedido',
          language: { code: 'pt_BR' },
          components: [
            {
              type: 'body',
              parameters: ['10001', 'Pedido recebido', 'AC-ABCDEF'].map(
                (text) => ({ type: 'text', text }),
              ),
            },
          ],
        },
      },
    ],
    [
      '+55 21 98888-8888',
      { type: 'text', text: { body: 'Seu pedido chegou!' } },
    ],
  ])(
    'envia pela Meta o formato de mensagem adequado ao destinatário de teste %s',
    async (teste, conteudo) => {
      vi.stubEnv('NOTIFY_EMAIL_PROVIDER', 'off');
      vi.stubEnv('NOTIFY_WHATSAPP_PROVIDER', 'meta');
      vi.stubEnv('WHATSAPP_API_VERSION', 'v27.0');
      vi.stubEnv('WHATSAPP_PHONE_NUMBER_ID', '1234567');
      vi.stubEnv('WHATSAPP_ACCESS_TOKEN', 'token-de-teste');
      vi.stubEnv('WHATSAPP_TEMPLATE_NAME', 'aroma_status_pedido');
      vi.stubEnv('WHATSAPP_TEMPLATE_LANGUAGE', 'pt_BR');
      vi.stubEnv('WHATSAPP_TEST_RECIPIENT', teste);
      const fetchMock = vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          Response.json({ messages: [{ id: 'wamid.teste' }] }),
        );
      vi.stubGlobal('fetch', fetchMock);
      const registro = {
        _id: '1',
        canal: 'whatsapp',
        destinatario: '5521988888888',
        whatsappAutorizado: true,
        status: 'pendente',
        tentativas: 0,
        proximaTentativaEm: new Date(),
        evento: 'recebido',
        pedidoNumero: 10001,
        codigoAcompanhamento: 'AC-ABCDEF',
        mensagem: 'Seu pedido chegou!',
        save: vi.fn(),
      };
      const find = vi.fn().mockReturnValue({
        sort: () => ({ limit: () => ({ exec: async () => [registro] }) }),
      });
      const updateOne = vi
        .fn()
        .mockReturnValue({ exec: async () => ({ modifiedCount: 1 }) });
      const service = new NotificationsService({
        find,
        updateOne,
      } as unknown as Model<Notificacao>);

      await service.processarFila();

      expect(find).toHaveBeenCalledWith(
        expect.objectContaining({
          $or: [
            {
              canal: 'whatsapp',
              whatsappAutorizado: true,
              ...(teste ? { destinatario: '5521988888888' } : {}),
            },
          ],
        }),
      );
      const [url, requisicao] = fetchMock.mock.calls[0];
      expect(url).toBe('https://graph.facebook.com/v27.0/1234567/messages');
      expect(JSON.parse(String(requisicao?.body))).toEqual({
        messaging_product: 'whatsapp',
        to: '5521988888888',
        ...conteudo,
      });
      expect(registro.status).toBe('enviada');
    },
  );
});
