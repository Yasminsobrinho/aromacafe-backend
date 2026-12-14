// Regras de frete e área atendida (funções puras, fáceis de testar).
// Valores em reais (Number), arredondados em 2 casas.

export interface ZonaEntrega {
  id: string;
  nome: string;
  bairros: string[];
  faixasCep: string[][]; // [["22010000","22081999"]]
  taxa: number;
  pedidoMinimo: number;
  freteGratisAcima: number | null;
  previsaoMin: number;
}

export interface CotacaoEntrega {
  atendida: boolean;
  motivo?: string;
  zona?: { id: string; nome: string };
  bairro?: string;
  cep?: string;
  subtotal: number;
  taxa: number;
  freteGratis: boolean;
  freteGratisAPartirDe: number | null;
  faltaParaFreteGratis: number;
  pedidoMinimo: number;
  pedidoMinimoOk: boolean;
  faltaParaMinimo: number;
  previsaoMin?: number;
  total: number;
  podeFinalizar: boolean;
}

export const arredondar = (n: number): number =>
  Math.round((n + Number.EPSILON) * 100) / 100;

export const soDigitos = (s: string): string => s.replace(/\D/g, '');

export const normalizar = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export function zonaPorBairro(
  zonas: ZonaEntrega[],
  bairro: string,
): ZonaEntrega | undefined {
  const alvo = normalizar(bairro);
  return zonas.find((z) => z.bairros.some((b) => normalizar(b) === alvo));
}

export function zonaPorCep(
  zonas: ZonaEntrega[],
  cep: string,
): ZonaEntrega | undefined {
  return zonas.find((z) =>
    z.faixasCep.some(([de, ate]) => cep >= de && cep <= ate),
  );
}

export function cotacaoRecusada(
  motivo: string,
  subtotal: number,
  extras: { bairro?: string; cep?: string } = {},
): CotacaoEntrega {
  return {
    atendida: false,
    motivo,
    ...extras,
    subtotal,
    taxa: 0,
    freteGratis: false,
    freteGratisAPartirDe: null,
    faltaParaFreteGratis: 0,
    pedidoMinimo: 0,
    pedidoMinimoOk: false,
    faltaParaMinimo: 0,
    total: subtotal,
    podeFinalizar: false,
  };
}

export function cotarZona(
  zona: ZonaEntrega,
  subtotal: number,
  extras: { bairro?: string; cep?: string } = {},
): CotacaoEntrega {
  const gratis = zona.freteGratisAcima !== null && subtotal >= zona.freteGratisAcima;
  const taxa = gratis ? 0 : zona.taxa;
  const minimoOk = subtotal >= zona.pedidoMinimo;

  return {
    atendida: true,
    zona: { id: zona.id, nome: zona.nome },
    ...extras,
    subtotal,
    taxa,
    freteGratis: gratis,
    freteGratisAPartirDe: zona.freteGratisAcima,
    faltaParaFreteGratis:
      zona.freteGratisAcima !== null && !gratis
        ? arredondar(zona.freteGratisAcima - subtotal)
        : 0,
    pedidoMinimo: zona.pedidoMinimo,
    pedidoMinimoOk: minimoOk,
    faltaParaMinimo: minimoOk ? 0 : arredondar(zona.pedidoMinimo - subtotal),
    previsaoMin: zona.previsaoMin,
    total: arredondar(subtotal + taxa),
    podeFinalizar: minimoOk,
    ...(minimoOk
      ? {}
      : { motivo: 'Pedido abaixo do mínimo para entrega nessa região' }),
  };
}