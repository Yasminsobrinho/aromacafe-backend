import type { Request } from 'express';

export interface JwtPayload {
  sub: string; // id do usuário
  email: string;
  role: string; // 'user' | 'admin'
}

export interface AuthRequest extends Request {
  user?: JwtPayload;
}
