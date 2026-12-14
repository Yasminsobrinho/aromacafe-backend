import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';

import { DeliveryZone } from './schemas/delivery-zone.schema.js';
import { CreateZonaDto, UpdateZonaDto } from './dto/zona.dto.js';
import {
  arredondar,
  CotacaoEntrega,
  cotacaoRecusada,
  cotarZona,
  soDigitos,
  zonaPorBairro,
  zonaPorCep,
  normalizar,
  ZonaEntrega,
} from './delivery.rules.js';

export interface EntradaCotacao {
  cep?: string;
  bairro?: string;
  subtotal?: number;
}

@Injectable()
export class DeliveryService implements OnModuleInit {
  private readonly logger = new Logger(DeliveryService.name);

  constructor(
    @InjectModel(DeliveryZone.name)
    private readonly zonaModel: Model<DeliveryZone>,
  ) {}

  /**
   * Só para desenvolvimento: DELIVERY_SEED_EXAMPLES=true cria zonas de EXEMPLO
   * (taxas e bairros inventados) se a coleção estiver vazia.
   */
  async onModuleInit(): Promise<void> {
    if (process.env.DELIVERY_SEED_EXAMPLES !== 'true') return;
    if ((await this.zonaModel.countDocuments()) > 0) return;
    await this.zonaModel.create([
      {
        nome: 'Copacabana e Leme',
        bairros: ['Copacabana', 'Leme'],
        faixasCep: [['22010000', '22081999']],
        taxa: 6,
        pedidoMinimo: 30,
        freteGratisAcima: 120,
        previsaoMin: 35,
      },
      {
        nome: 'Zona Sul próxima',
        bairros: ['Ipanema', 'Arpoador', 'Botafogo', 'Urca', 'Lagoa'],
        taxa: 12,
        pedidoMinimo: 40,
        freteGratisAcima: 150,
        previsaoMin: 50,
      },
    ]);
    this.logger.warn('Zonas de entrega de EXEMPLO criadas (DELIVERY_SEED_EXAMPLES).');
  }

  // ---------- Cotação ----------

  /**
   * Calcula frete e valida a área atendida.
   * Com CEP, usa as faixas cadastradas ou confirma bairro, cidade e UF pelo ViaCEP.
   * Sem CEP, o bairro informado serve para uma estimativa.
   */
  async cotar(entrada: EntradaCotacao): Promise<CotacaoEntrega> {
    const subtotal = arredondar(Math.max(0, entrada.subtotal ?? 0));
    const cep = soDigitos(entrada.cep ?? '');
    const bairroInformado = entrada.bairro?.trim() || undefined;

    if (entrada.cep && !/^\d{5}-?\d{3}$/.test(entrada.cep)) {
      return cotacaoRecusada('CEP inválido', subtotal);
    }
    if (!cep && !bairroInformado) {
      return cotacaoRecusada('Informe o CEP ou o bairro', subtotal);
    }

    const zonas = await this.zonasAtivas();
    let zona = cep ? zonaPorCep(zonas, cep) : undefined;
    let bairro = bairroInformado;
    const cidade = process.env.DELIVERY_CITY?.trim();
    const uf = process.env.DELIVERY_STATE?.trim().toUpperCase();
    if (!cep && bairroInformado) {
      zona = zonaPorBairro(zonas, bairroInformado);
    } else if (cep && !zona && cidade && uf) {
      const info = await this.buscarCep(cep);
      if (info?.bairro && info.localidade && normalizar(info.localidade) === normalizar(cidade) &&
          info.uf === uf) {
        bairro = info.bairro;
        zona = zonaPorBairro(zonas, info.bairro);
      }
    }

    const extras = { bairro, cep: cep || undefined };
    if (!zona) {
      return cotacaoRecusada(
        'Ainda não entregamos nessa região. Você pode retirar na loja!',
        subtotal,
        extras,
      );
    }
    return cotarZona(zona, subtotal, extras);
  }

  private async zonasAtivas(): Promise<ZonaEntrega[]> {
    const docs = await this.zonaModel
      .find({ ativo: true })
      .sort({ taxa: 1 })
      .lean()
      .exec();
    return docs.map((d) => ({
      id: String(d._id),
      nome: d.nome,
      bairros: d.bairros ?? [],
      faixasCep: d.faixasCep ?? [],
      taxa: d.taxa,
      pedidoMinimo: d.pedidoMinimo ?? 0,
      freteGratisAcima: d.freteGratisAcima ?? null,
      previsaoMin: d.previsaoMin ?? 40,
    }));
  }

  // ViaCEP é opcional (VIACEP_ENABLED=false desliga). Falha = ignora.
  private async buscarCep(cep: string): Promise<{
    bairro?: string;
    localidade?: string;
    uf?: string;
  } | null> {
    if (process.env.VIACEP_ENABLED === 'false') return null;
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
        signal: AbortSignal.timeout(3000),
      });
      if (!r.ok) return null;
      const d = (await r.json()) as { erro?: boolean; bairro?: string; localidade?: string; uf?: string };
      return d.erro ? null : d;
    } catch {
      return null;
    }
  }

  // ---------- Zonas (CRUD) ----------

  async listarAtivas() {
    const zonas = await this.zonasAtivas();
    return zonas.map((z) => ({ ...z, ativo: true }));
  }

  async listarTodas() {
    const docs = await this.zonaModel.find().sort({ nome: 1 }).lean().exec();
    return docs.map((d) => this.apresentar(d));
  }

  async criar(dto: CreateZonaDto) {
    this.validarFaixas(dto.faixasCep);
    const zona = await this.zonaModel.create(dto);
    return this.apresentar(zona.toObject());
  }

  async atualizar(id: string, dto: UpdateZonaDto) {
    this.validarId(id);
    this.validarFaixas(dto.faixasCep);
    const zona = await this.zonaModel
      .findByIdAndUpdate(id, { $set: dto }, { new: true, runValidators: true })
      .lean()
      .exec();
    if (!zona) throw new NotFoundException('Zona não encontrada');
    return this.apresentar(zona);
  }

  /** Desativa em vez de apagar, para manter o histórico dos pedidos. */
  async desativar(id: string): Promise<void> {
    this.validarId(id);
    const zona = await this.zonaModel
      .findByIdAndUpdate(id, { $set: { ativo: false } })
      .exec();
    if (!zona) throw new NotFoundException('Zona não encontrada');
  }

  private validarId(id: string): void {
    if (!isValidObjectId(id)) throw new BadRequestException('Id inválido');
  }

  private validarFaixas(faixas?: string[][]): void {
    if (!faixas) return;
    const ok = faixas.every(
      (f) =>
        Array.isArray(f) &&
        f.length === 2 &&
        f.every((c) => /^\d{8}$/.test(c)) &&
        f[0] <= f[1],
    );
    if (!ok) {
      throw new BadRequestException(
        'faixasCep deve ser uma lista de pares de CEPs com 8 dígitos, ex.: [["22010000","22081999"]]',
      );
    }
  }

  private apresentar(d: {
    _id: unknown;
    nome: string;
    bairros?: string[];
    faixasCep?: string[][];
    taxa: number;
    pedidoMinimo?: number;
    freteGratisAcima?: number | null;
    previsaoMin?: number;
    ativo?: boolean;
  }) {
    return {
      id: String(d._id),
      nome: d.nome,
      bairros: d.bairros ?? [],
      faixasCep: d.faixasCep ?? [],
      taxa: d.taxa,
      pedidoMinimo: d.pedidoMinimo ?? 0,
      freteGratisAcima: d.freteGratisAcima ?? null,
      previsaoMin: d.previsaoMin ?? 40,
      ativo: d.ativo ?? true,
    };
  }
}
