import { Router, Request, Response, NextFunction } from 'express';
import { authenticateJWT } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenantGuard';
import { prisma } from '../config/prisma';

const router = Router();
router.use(authenticateJWT, tenantGuard);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (q.length < 2) {
      return res.json({ leads: [], deals: [], companies: [], contacts: [], tasks: [] });
    }

    const organizationId = req.organizationId!;
    const [leads, deals, companies, contacts, tasks] = await Promise.all([
      prisma.lead.findMany({
        where: {
          organizationId,
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { company: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, name: true, company: true, status: true },
        take: 5,
      }),
      prisma.deal.findMany({
        where: { organizationId, title: { contains: q, mode: 'insensitive' } },
        select: { id: true, title: true, value: true, stage: true },
        take: 5,
      }),
      prisma.company.findMany({
        where: {
          organizationId,
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { industry: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, name: true, industry: true },
        take: 5,
      }),
      prisma.contact.findMany({
        where: {
          organizationId,
          OR: [
            { firstName: { contains: q, mode: 'insensitive' } },
            { lastName: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, firstName: true, lastName: true, email: true, jobTitle: true },
        take: 5,
      }),
      prisma.task.findMany({
        where: { organizationId, title: { contains: q, mode: 'insensitive' } },
        select: { id: true, title: true, priority: true, status: true },
        take: 5,
      }),
    ]);

    return res.json({ leads, deals, companies, contacts, tasks });
  } catch (err) {
    next(err);
  }
});

export default router;
