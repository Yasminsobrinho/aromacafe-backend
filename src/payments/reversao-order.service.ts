import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface EstadoOrder {
  id: string;
  total_amount?: string;
  status?: string;
  status_detail?: string;
  total_paid_amount?: string;
  transactions?: { payments?: { status?: string }[] };
}

type ResultadoReversao = 'cancelado' | 'estornado';

function resultado(order: EstadoOrder): ResultadoReversao | undefined {
  if (order.status === 'refunded' || order.status_detail === 'refunded') return 'estornado';
  if (order.status === 'canceled' || order.status === 'cancelled' ||
      (order.status === 'failed' && order.status_detail === 'expired')) return 'cancelado';
  if (order.status === 'failed' && order.transactions?.payments?.[0]?.status === 'failed'
      && Number(order.total_paid_amount ?? 0) === 0) return 'cancelado';
  return undefined;
}

@Injectable()
export class ReversaoOrderService {
  constructor(private readonly config: ConfigService) {}

  async reverter(id: string, total: number, chave: string): Promise<ResultadoReversao> {
    const token = this.config.get<string>('MERCADO_PAGO_ACCESS_TOKEN');
    if (!token) throw new ServiceUnavailableException('O Mercado Pago está indisponível. Fale com a loja.');

    const url = `https://api.mercadopago.com/v1/orders/${encodeURIComponent(id)}`;
    const ler = () => this.consultar(url, token, id);
    const acionar = (operacao: 'cancel' | 'refund') => this.consultar(`${url}/${operacao}`, token, id, `${chave}-${operacao}`);
    let order = await ler();
    if (!order || Math.round(Number(order.total_amount) * 100) !== Math.round(total * 100)) {
      throw new ServiceUnavailableException('Não foi possível conferir a cobrança no Mercado Pago. Tente novamente ou fale com a loja.');
    }

    const jaRevertido = resultado(order);
    if (jaRevertido) return jaRevertido;

    if (order.status === 'created' || order.status === 'action_required') {
      const cancelada = await acionar('cancel');
      if (cancelada && resultado(cancelada) === 'cancelado') return 'cancelado';
      // Se a aprovação chegou junto com o cancelamento, o pagamento precisa de estorno.
      order = await ler() ?? order;
      const confirmacao = resultado(order);
      if (confirmacao) return confirmacao;
    }

    if (order.status === 'processed' && order.status_detail === 'accredited') {
      const estornada = await acionar('refund');
      if (estornada && resultado(estornada) === 'estornado') return 'estornado';
      const atualizada = await ler();
      if (atualizada && resultado(atualizada) === 'estornado') return 'estornado';
    }

    throw new ServiceUnavailableException('O Mercado Pago ainda não confirmou a reversão. Tente novamente ou fale com a loja.');
  }

  private async consultar(url: string, token: string, id: string, chave?: string): Promise<EstadoOrder | undefined> {
    try {
      const resposta = await fetch(url, {
        method: chave ? 'POST' : 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          ...(chave ? { 'X-Idempotency-Key': chave, 'Content-Type': 'application/json' } : {}),
        },
        redirect: 'error',
        signal: AbortSignal.timeout(5_000),
      });
      if (!resposta.ok) return undefined;
      const order = await resposta.json() as EstadoOrder;
      return order.id === id ? order : undefined;
    } catch {
      return undefined;
    }
  }
}
