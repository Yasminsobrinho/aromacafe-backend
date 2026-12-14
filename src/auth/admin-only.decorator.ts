import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AdminGuard } from './admin.guard.js';
import { AuthGuard } from './auth.guard.js';

// Uso: @AdminOnly() no controller ou no método.
// 401 se não estiver logado, 403 se estiver logado mas não for admin.
export const AdminOnly = () =>
  applyDecorators(UseGuards(AuthGuard, AdminGuard), ApiBearerAuth());