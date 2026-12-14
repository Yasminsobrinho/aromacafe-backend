// Estados do pedido e transições permitidas.
// Entrega: recebido → preparando → pronto → saiu_para_entrega → entregue
// Retirada: recebido → preparando → pronto → entregue
// Cancelar é possível até a entrega.
export const STATUS = [
  'aguardando_pagamento',
  'recebido',
  'preparando',
  'pronto',
  'saiu_para_entrega',
  'entregue',
  'cancelado',
] as const;

export type PedidoStatus = (typeof STATUS)[number];
export type TipoEntrega = 'entrega' | 'retirada';

export const STATUS_LABEL: Record<PedidoStatus, string> = {
  aguardando_pagamento: 'Aguardando pagamento',
  recebido: 'Pedido recebido',
  preparando: 'Em preparo',
  pronto: 'Pronto',
  saiu_para_entrega: 'Saiu para entrega',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
};

export function proximosStatus(
  status: PedidoStatus,
  tipoEntrega: TipoEntrega,
): PedidoStatus[] {
  switch (status) {
    case 'aguardando_pagamento':
  return [];
    case 'recebido':
      return ['preparando', 'cancelado'];
    case 'preparando':
      return ['pronto', 'cancelado'];
    case 'pronto':
      return tipoEntrega === 'entrega'
        ? ['saiu_para_entrega', 'cancelado']
        : ['entregue', 'cancelado'];
    case 'saiu_para_entrega':
      return ['entregue', 'cancelado'];
    default:
      return [];
  }
}

export const statusEncerrado = (s: PedidoStatus): boolean =>
  s === 'entregue' || s === 'cancelado';