import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';

@Controller()
@ApiTags('Aplicação')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({
    summary: 'Retorna a mensagem de inicialização da aplicação.',
  })
  @ApiOkResponse({ description: 'Aplicação disponível.', type: String })
  getHello(): string {
    return this.appService.getHello();
  }
}
