import crypto from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import { LeadStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import { recordAuditLog } from '../services/auditService';

const router = Router();

const inboundLeadSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  company: z.string().min(1).max(120),
});

router.post('/leads', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawKey = req.header('x-api-key')?.trim();
    if (!rawKey) throw new AppError('Missing X-API-Key header.', 401);

    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
    const apiKey = await prisma.apiKey.findUnique({ where: { keyHash } });
    if (!apiKey || apiKey.revoked) throw new AppError('Invalid or revoked API key.', 401);

    const data = inboundLeadSchema.parse(req.body);

    const lead = await prisma.lead.create({
      data: {
        organizationId: apiKey.organizationId,
        name: data.name,
        email: data.email,
        company: data.company,
        status: LeadStatus.NEW,
      },
    });

    await prisma.apiKey.update({
      where: { id: apiKey.id },
      data: { lastUsedAt: new Date() },
    });

    await recordAuditLog({
      organizationId: apiKey.organizationId,
      action: 'WEBHOOK_LEAD_CAPTURED',
      resource: 'Lead',
      resourceId: lead.id,
      ipAddress: req.ip,
      details: `Captured lead "${lead.name}" (${lead.company}) via API key "${apiKey.name}"`,
    });

    return res.status(201).json({ lead });
  } catch (err) {
    next(err);
  }
});

export default router;
