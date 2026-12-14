import { IsBoolean } from 'class-validator';

export class AtualizarPreferenciaWhatsAppDto {
  @IsBoolean()
  receberWhatsApp: boolean;
}
