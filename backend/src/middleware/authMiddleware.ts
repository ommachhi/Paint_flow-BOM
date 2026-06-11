// src/middleware/authMiddleware.ts
import type { Request, Response, NextFunction } from 'express';

export const protect = (req: Request, res: Response, next: NextFunction) => {
  next();
};
