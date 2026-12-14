
import {
  Body,
  Controller,
  Headers,
  HttpCode,
  Post,
  Query,
} from '@nestjs/common';

import { PaymentsService } from './payments.service.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  criarPagamento(@Body() dados: CreatePaymentDto) {
    return this.paymentsService.criarPagamento(dados);
  }

  // Receber notificações do Mercado Pago
  @Post('webhook')
  @HttpCode(200)
  receberWebhook(
    @Headers('x-signature') assinatura: string,
    @Headers('x-request-id') requestId: string,
    @Query('data.id') dataId: string,
  ) {
    return this.paymentsService.processarWebhook({
      assinatura,
      requestId,
      dataId,
    });
  }
}
