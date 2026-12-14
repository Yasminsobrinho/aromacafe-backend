import { arredondar } from '../delivery/delivery.rules.js';

export interface ResultadoCupom {
  valido: boolean;
  desconto: number;
}

/**
 * Regras dos cupons (as mesmas que a tela do carrinho mostra):
 *  - AROMA10: 10% do subtotal
 *  - CAFE5:   R$ 5,00 (nunca mais que o subtotal)
 * Sem cupom → válido, desconto 0. Cupom desconhecido → inválido.
 */
export function calcularDescontoCupom(
  codigo: string | undefined | null,
  subtotal: number,
): ResultadoCupom {
  const cupom = (codigo ?? '').trim().toUpperCase();
  if (!cupom) return { valido: true, desconto: 0 };

  if (cupom === 'AROMA10') {
    return { valido: true, desconto: arredondar(subtotal * 0.1) };
  }
  if (cupom === 'CAFE5') {
    return { valido: true, desconto: arredondar(Math.min(5, subtotal)) };
  }
  return { valido: false, desconto: 0 };
}