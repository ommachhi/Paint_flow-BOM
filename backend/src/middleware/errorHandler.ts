import type { NextFunction, Request, Response } from 'express';

export function notFound(_req: Request, res: Response, next: NextFunction) {
  res.status(404).json({ message: 'Route not found' });
  next();
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  const message = err instanceof Error ? err.message : 'Internal server error';
  res.status(500).json({ message });
}
