import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateProdutoDto } from './create-produto.dto.js';

// No PATCH, todos os campos são opcionais.
// A categoria não pode ser trocada, porque o produto mudaria de coleção.
export class UpdateProdutoDto extends PartialType(
  OmitType(CreateProdutoDto, ['categoria'] as const),
) {}