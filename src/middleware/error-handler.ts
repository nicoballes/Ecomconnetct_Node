import type { ErrorRequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { AppError } from '../lib/http';

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({ success: false, message: 'Revisa los datos enviados.', details: error.flatten() });
    return;
  }
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ success: false, message: error.message, details: error.details });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      res.status(409).json({ success: false, message: 'Ya existe un registro con ese dato.' });
      return;
    }
    if (error.code === 'P2025') {
      res.status(404).json({ success: false, message: 'No se encontró el registro solicitado.' });
      return;
    }
  }
  console.error(error);
  res.status(500).json({ success: false, message: 'Ocurrió un error interno.' });
};
