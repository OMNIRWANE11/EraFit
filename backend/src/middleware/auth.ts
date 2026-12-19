import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../db/defaults';

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export function getUserId(req: Request): string {
  return req.userId || 'user-demo';
}

export function resolveUserMiddleware(req: Request, _res: Response, next: NextFunction) {
  const headerId = req.header('x-user-id');
  req.userId = headerId && headerId.trim() ? headerId.trim() : 'user-demo';
  next();
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: { code: err.code, message: err.message },
    });
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded image exceeds the 8MB maximum file size limit.'
        : err.message;
    return res.status(400).json({
      error: { code: `UPLOAD_${err.code}`, message },
    });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.errors.map((e) => `${e.path.join('.') || 'field'}: ${e.message}`).join('; '),
      },
    });
  }

  console.error('[EraFit API Error]', err);
  return res.status(500).json({
    error: { code: 'INTERNAL_SERVER_ERROR', message: 'An unexpected error occurred.' },
  });
}
