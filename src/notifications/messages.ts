import { PedidoStatus, STATUS_LABEL } from '../pedidos/pedido-status.js';

export interface DadosPedidoMensagem {
  numero: number;
  total: number;
  tipoEntrega: string;
  codigoAcompanhamento?: string;
  cliente: { nome: string; bairro?: string };
}

const reais = (v: number): string =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const primeiroNome = (nome: string): string => nome.trim().split(/\s+/)[0];

export function linkAcompanhamento(codigo?: string): string | null {
  const base = (process.env.PUBLIC_URL ?? '').replace(/\/$/, '');
  return base && codigo ? `${base}/acompanhar/${codigo}` : null;
}

export function montarMensagem(
  p: DadosPedidoMensagem,
  status: PedidoStatus,
  nota?: string,
): { assunto: string; texto: string } {
  const nome = primeiroNome(p.cliente.nome);
  const entrega = p.tipoEntrega === 'entrega';
  const link = linkAcompanhamento(p.codigoAcompanhamento);
  const acompanhe = link
    ? `\nAcompanhe: ${link}`
    : p.codigoAcompanhamento
      ? `\nCódigo de acompanhamento: ${p.codigoAcompanhamento}`
      : '';

  const textos: Record<PedidoStatus, string> = {
    aguardando_pagamento: 'Aguardando confirmação do pagamento',
    recebido: `Olá, ${nome}! Recebemos seu pedido #${p.numero} no Aroma Café (${reais(p.total)}).${acompanhe}`,
    preparando: `${nome}, estamos preparando seu pedido #${p.numero}. Falta pouco! ☕`,
    pronto: entrega
      ? `${nome}, seu pedido #${p.numero} está pronto e aguardando o entregador.`
      : `${nome}, seu pedido #${p.numero} está pronto para retirada no balcão. ☕`,
    saiu_para_entrega: `${nome}, seu pedido #${p.numero} saiu para entrega e chega em instantes! 🛵`,
    entregue: `${nome}, pedido #${p.numero} entregue. Obrigado e bom café! ☕`,
    cancelado: `${nome}, seu pedido #${p.numero} foi cancelado.${nota ? ` Motivo: ${nota}.` : ''} Qualquer dúvida, é só responder esta mensagem.`,
  };

  return {
    assunto: `Aroma Café – Pedido #${p.numero}: ${STATUS_LABEL[status]}`,
    texto: textos[status],
  };
}

export function montarMensagemLoja(p: DadosPedidoMensagem): string {
  const tipo =
    p.tipoEntrega === 'entrega'
      ? `entrega (${p.cliente.bairro ?? '-'})`
      : 'retirada';
  return `🔔 Novo pedido #${p.numero} – ${primeiroNome(p.cliente.nome)} – ${reais(p.total)} – ${tipo}`;
}

// WhatsApp: só dígitos com DDI (55 = Brasil)
export function normalizarTelefone(telefone: string): string {
  const d = telefone.replace(/\D/g, '');
  return !telefone.trim().startsWith('+') && /^\d{10,11}$/.test(d)
    ? `55${d}`
    : d;
}
