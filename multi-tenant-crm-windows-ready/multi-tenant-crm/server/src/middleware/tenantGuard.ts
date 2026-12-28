import { Request, Response, NextFunction } from 'express';

export function tenantGuard(req: Request, res: Response, next: NextFunction) {
  if (!req.user || !req.user.organizationId) {
    return res.status(403).json({ error: 'Tenant context missing. Access denied.' });
  }

  if (req.body && typeof req.body === 'object' && 'organizationId' in req.body) {
    delete req.body.organizationId;
  }

  req.organizationId = req.user.organizationId;
  next();
}
