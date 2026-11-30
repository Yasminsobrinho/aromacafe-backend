import { Body, Controller, Get, Patch, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UsersService } from './users.service.js';
import { UpdateMeDto } from './dto/update-me.dto.js';
import { AuthGuard } from '../auth/auth.guard.js';
import type { AuthRequest } from '../auth/auth.types.js';

@ApiTags('Usuários')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller(['users', 'usuarios'])
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Perfil do usuário logado' })
  @ApiOkResponse({ description: 'Dados do usuário (sem senha)' })
  @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado' })
  me(@Req() req: AuthRequest) {
    return this.usersService.findById(req.user!.sub);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Atualiza o perfil do usuário logado' })
  @ApiOkResponse({ description: 'Usuário atualizado' })
  @ApiBadRequestResponse({ description: 'Dados inválidos' })
  @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado' })
  updateMe(@Req() req: AuthRequest, @Body() dto: UpdateMeDto) {
    return this.usersService.updateMe(req.user!.sub, dto);
  }
}
