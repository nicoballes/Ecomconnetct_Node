import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { UserRole } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError } from '../lib/http';

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw new AppError(401, 'Debes iniciar sesión.');
    const token = header.slice(7);
    const payload = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload;
    if (!payload.sub) throw new AppError(401, 'Token inválido.');

    const user = await prisma.user.findUnique({ where: { id: String(payload.sub) }, select: { id: true, role: true, active: true } });
    if (!user || !user.active) throw new AppError(401, 'La sesión no está disponible.');
    req.user = { id: user.id, role: user.role };
    next();
  } catch (error) {
    next(error instanceof AppError ? error : new AppError(401, 'La sesión expiró o no es válida.'));
  }
}

export const allowRoles = (...roles: UserRole[]) => (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user) return next(new AppError(401, 'Debes iniciar sesión.'));
  if (!roles.includes(req.user.role)) return next(new AppError(403, 'No tienes permisos para realizar esta acción.'));
  next();
};
