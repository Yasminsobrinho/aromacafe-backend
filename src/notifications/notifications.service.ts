import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { PedidoStatus, STATUS_LABEL } from '../pedidos/pedido-status.js';
import {
  DadosPedidoMensagem,
  montarMensagem,
  montarMensagemLoja,
  normalizarTelefone,
} from './messages.js';
import { type Canal, Notificacao } from './schemas/notificacao.schema.js';

const MAX_TENTATIVAS = 3;

export interface DadosPedidoNotificacao extends DadosPedidoMensagem {
  cliente: DadosPedidoMensagem['cliente'] & {
    email: string;
    telefone: string;
    receberWhatsApp?: boolean;
  };
}

type EmailTransporter = {
  sendMail(opts: {
    from: string;
    to: string;
    subject: string;
    text: string;
  }): Promise<unknown>;
};

@Injectable()
export class NotificationsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationsService.name);
  private timer?: NodeJS.Timeout;
  private processando = false;
  private transporter?: EmailTransporter;

  constructor(
    @InjectModel(Notificacao.name)
    private readonly notificacaoModel: Model<Notificacao>,
  ) {}

  // Reenvia, a cada 30 s, o que ainda está pendente ou falhou (até 3 tentativas).
  async onModuleInit(): Promise<void> {
    await this.notificacaoModel.init();
    this.timer = setInterval(() => void this.processarFila(), 30_000);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private provedor(canal: Canal): string {
    return canal === 'email'
      ? (process.env.NOTIFY_EMAIL_PROVIDER ?? 'off')
      : (process.env.NOTIFY_WHATSAPP_PROVIDER ?? 'off');
  }

  private destinatarioTeste(): string | undefined {
    const numero = process.env.WHATSAPP_TEST_RECIPIENT?.trim();
    return this.provedor('whatsapp') === 'meta' && numero
      ? normalizarTelefone(numero)
      : undefined;
  }

  private filtrosDeEnvio() {
    const filtros: {
      canal: Canal;
      whatsappAutorizado?: boolean;
      destinatario?: string;
    }[] = [];
    if (this.provedor('email') !== 'off') filtros.push({ canal: 'email' });
    if (this.provedor('whatsapp') !== 'off') {
      const teste = this.destinatarioTeste();
      filtros.push({
        canal: 'whatsapp',
        whatsappAutorizado: true,
        ...(teste !== undefined ? { destinatario: teste } : {}),
      });
    }
    return filtros;
  }

  /** Enfileira as mensagens dos canais ativos e o aviso da loja, quando configurado. */
  async enfileirar(
    pedido: DadosPedidoNotificacao,
    evento: PedidoStatus,
    nota?: string,
  ): Promise<void> {
    const { assunto, texto } = montarMensagem(pedido, evento, nota);
    const base = { pedidoNumero: pedido.numero, evento };

    const docs: Partial<Notificacao>[] = [];
    if (this.provedor('email') !== 'off') {
      docs.push({
        ...base,
        canal: 'email',
        destinatario: pedido.cliente.email,
        assunto,
        mensagem: texto,
      });
    }
    if (this.provedor('whatsapp') !== 'off') {
      const teste = this.destinatarioTeste();
      const destinatario = normalizarTelefone(pedido.cliente.telefone);
      const whatsapp = {
        canal: 'whatsapp',
        whatsappAutorizado: true,
        codigoAcompanhamento: pedido.codigoAcompanhamento,
      };
      if (
        pedido.cliente.receberWhatsApp &&
        (teste === undefined || destinatario === teste)
      ) {
        docs.push({ ...base, ...whatsapp, destinatario, mensagem: texto });
      }
      const loja = process.env.NOTIFY_STAFF_PHONE;
      if (loja && teste === undefined && evento === 'recebido') {
        docs.push({
          ...whatsapp,
          pedidoNumero: pedido.numero,
          evento: 'novo_pedido_loja',
          destinatario: normalizarTelefone(loja),
          mensagem: montarMensagemLoja(pedido),
        });
      }
    }
    for (const doc of docs) {
      try {
        await this.notificacaoModel
          .updateOne(
            {
              pedidoNumero: doc.pedidoNumero,
              evento: doc.evento,
              canal: doc.canal,
              enfileiramentoUnico: true,
            },
            { $setOnInsert: doc },
            { upsert: true },
          )
          .exec();
      } catch (erro) {
        if ((erro as { code?: number }).code !== 11000) throw erro;
      }
    }
  }

  dispararAgora(): void {
    setImmediate(() => void this.processarFila());
  }

  async processarFila(): Promise<void> {
    if (this.processando) return;
    const filtros = this.filtrosDeEnvio();
    if (!filtros.length) return;
    this.processando = true;
    try {
      const fila = await this.notificacaoModel
        .find({
          $or: filtros,
          status: { $in: ['pendente', 'falhou'] },
          tentativas: { $lt: MAX_TENTATIVAS },
          proximaTentativaEm: { $lte: new Date() },
        })
        .sort({ createdAt: 1 })
        .limit(20)
        .exec();

      for (const n of fila) {
        const reserva = await this.notificacaoModel
          .updateOne(
            {
              _id: n._id,
              status: n.status,
              tentativas: n.tentativas,
              proximaTentativaEm: n.proximaTentativaEm,
            },
            { $set: { proximaTentativaEm: new Date(Date.now() + 120_000) } },
          )
          .exec();
        if (reserva.modifiedCount !== 1) continue;

        try {
          await this.enviar(n);
          n.status = 'enviada';
          n.enviadaEm = new Date();
          n.erro = undefined;
        } catch (e) {
          const espera = (n.tentativas + 1) * 2; // minutos
          n.status = 'falhou';
          n.erro = String((e as Error).message).slice(0, 300);
          n.proximaTentativaEm = new Date(Date.now() + espera * 60_000);
        }
        n.tentativas += 1;
        await n.save();
      }
    } catch (e) {
      this.logger.error(`Falha ao processar a fila: ${(e as Error).message}`);
    } finally {
      this.processando = false;
    }
  }

  async listar(status?: string) {
    const filtro = status ? { status } : {};
    return this.notificacaoModel
      .find(filtro)
      .sort({ createdAt: -1 })
      .limit(200)
      .lean()
      .exec();
  }

  /** Recoloca na fila uma notificação que esgotou as tentativas. */
  async reenviar(id: string): Promise<boolean> {
    const filtros = this.filtrosDeEnvio();
    if (!filtros.length) return false;
    const r = await this.notificacaoModel
      .updateOne(
        {
          _id: id,
          $or: filtros,
          status: 'falhou',
          tentativas: { $gte: MAX_TENTATIVAS },
        },
        {
          $set: {
            status: 'pendente',
            tentativas: 0,
            proximaTentativaEm: new Date(),
          },
          $unset: { erro: '' },
        },
      )
      .exec();
    if (r.modifiedCount === 0) return false;
    this.dispararAgora();
    return true;
  }

  // ---------- Envio ----------

  private async enviar(n: Notificacao): Promise<void> {
    return n.canal === 'whatsapp'
      ? this.enviarWhatsapp(n)
      : this.enviarEmail(n);
  }

  // NOTIFY_WHATSAPP_PROVIDER: off (padrão) | console | webhook | meta
  private async enviarWhatsapp(n: Notificacao): Promise<void> {
    const provider = this.provedor('whatsapp');
    if (provider === 'off') return;
    if (provider === 'console') {
      this.logger.log(`[whatsapp] para ${n.destinatario}: ${n.mensagem}`);
      return;
    }
    if (provider === 'meta') return this.enviarWhatsAppMeta(n);
    if (provider !== 'webhook') {
      throw new Error(`NOTIFY_WHATSAPP_PROVIDER desconhecido: ${provider}`);
    }
    const url = process.env.NOTIFY_WEBHOOK_URL;
    if (!url) throw new Error('NOTIFY_WEBHOOK_URL não configurada');

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (process.env.NOTIFY_WEBHOOK_TOKEN) {
      headers.Authorization = `Bearer ${process.env.NOTIFY_WEBHOOK_TOKEN}`;
    }
    const r = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        canal: 'whatsapp',
        para: n.destinatario,
        mensagem: n.mensagem,
        evento: n.evento,
        pedido: n.pedidoNumero,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) throw new Error(`Webhook respondeu ${r.status}`);
  }

  private async enviarWhatsAppMeta(n: Notificacao): Promise<void> {
    const numeroId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
    const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
    const versao = process.env.WHATSAPP_API_VERSION?.trim() || 'v27.0';
    if (
      !numeroId ||
      !/^\d+$/.test(numeroId) ||
      !token ||
      !/^v\d+\.\d+$/.test(versao)
    ) {
      throw new Error(
        'Credenciais da API do WhatsApp incompletas ou inválidas.',
      );
    }
    const teste = this.destinatarioTeste();
    if (
      !n.whatsappAutorizado ||
      !/^\d{10,15}$/.test(n.destinatario) ||
      (teste !== undefined && n.destinatario !== teste)
    ) {
      throw new Error('Destinatário do WhatsApp inválido ou sem autorização.');
    }

    const status =
      n.evento === 'novo_pedido_loja'
        ? 'Novo pedido recebido'
        : STATUS_LABEL[n.evento as PedidoStatus];
    const conteudo =
      teste !== undefined
        ? { type: 'text', text: { body: n.mensagem } }
        : {
            type: 'template',
            template: {
              name:
                process.env.WHATSAPP_TEMPLATE_NAME?.trim() ||
                'aroma_status_pedido',
              language: {
                code: process.env.WHATSAPP_TEMPLATE_LANGUAGE?.trim() || 'pt_BR',
              },
              components: [
                {
                  type: 'body',
                  parameters: [
                    String(n.pedidoNumero),
                    status ?? n.evento,
                    n.codigoAcompanhamento ?? 'indisponível',
                  ].map((text) => ({ type: 'text', text })),
                },
              ],
            },
          };
    const resposta = await fetch(
      `https://graph.facebook.com/${versao}/${numeroId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: n.destinatario,
          ...conteudo,
        }),
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
      },
    );
    const dados = (await resposta.json().catch(() => null)) as {
      messages?: { id?: string }[];
      error?: { code?: number };
    } | null;
    if (!resposta.ok || !dados?.messages?.[0]?.id) {
      const codigo = dados?.error?.code;
      throw new Error(
        `WhatsApp respondeu ${resposta.status}${typeof codigo === 'number' ? ` (código ${codigo})` : ''}.`,
      );
    }
  }

  // NOTIFY_EMAIL_PROVIDER: off (padrão) | console | smtp
  private async enviarEmail(n: Notificacao): Promise<void> {
    const provider = this.provedor('email');
    if (provider === 'off') return;
    if (provider === 'console') {
      this.logger.log(
        `[e-mail] para ${n.destinatario} (${n.assunto}): ${n.mensagem}`,
      );
      return;
    }
    if (provider !== 'smtp') {
      throw new Error(`NOTIFY_EMAIL_PROVIDER desconhecido: ${provider}`);
    }
    const transporter = await this.obterTransporter();
    await transporter.sendMail({
      from:
        process.env.SMTP_FROM ??
        (process.env.SMTP_USER
          ? `Aroma Café <${process.env.SMTP_USER}>`
          : 'Aroma Café <nao-responda@aromacafe.com.br>'),
      to: n.destinatario,
      subject: n.assunto ?? 'Aroma Café',
      text: n.mensagem,
    });
  }

  private async obterTransporter(): Promise<EmailTransporter> {
    if (this.transporter) return this.transporter;
    const host = process.env.SMTP_HOST;
    if (!host) throw new Error('SMTP_HOST não configurado');

    const mod = (await import('nodemailer')) as unknown as {
      createTransport?: (o: object) => EmailTransporter;
      default?: { createTransport: (o: object) => EmailTransporter };
    };
    const createTransport = mod.default?.createTransport ?? mod.createTransport;
    if (!createTransport) throw new Error('nodemailer indisponível');

    this.transporter = createTransport({
      host,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === 'true',
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 30_000,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
    return this.transporter;
  }
}
