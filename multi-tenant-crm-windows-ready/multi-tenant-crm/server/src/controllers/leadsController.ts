import { Request, Response, NextFunction } from 'express';
import { ActivityType, DealStage, LeadStatus, Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import { invalidateOrgAnalyticsCache } from '../services/analyticsService';

const uuidSchema = z.string().uuid('Invalid UUID format');

const createLeadSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  company: z.string().min(1).max(120),
  status: z.nativeEnum(LeadStatus).optional(),
  assignedToId: z.string().uuid().optional().or(z.literal('')),
});

const updateLeadSchema = createLeadSchema.partial();

const convertLeadSchema = z.object({
  title: z.string().min(2).max(150).optional(),
  value: z.coerce.number().nonnegative().default(10000),
  stage: z.nativeEnum(DealStage).default(DealStage.LEAD),
});

async function assertUserInOrg(userId: string, organizationId: string) {
  const user = await prisma.user.findFirst({
    where: { id: userId, organizationId },
    select: { id: true },
  });
  if (!user) throw new AppError('Assigned user does not belong to your organization.', 400);
}

export async function listLeads(req: Request, res: Response, next: NextFunction) {
  try {
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const rawCursor = typeof req.query.cursor === 'string' && req.query.cursor.trim() ? req.query.cursor.trim() : undefined;
    const cursor = rawCursor ? uuidSchema.parse(rawCursor) : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' && req.query.status !== 'ALL'
      ? z.nativeEnum(LeadStatus).parse(req.query.status)
      : undefined;

    const leads = await prisma.lead.findMany({
      where: {
        organizationId: req.organizationId!,
        ...(status ? { status } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { company: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: { assignedTo: { select: { id: true, fullName: true, email: true } } },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: { createdAt: 'desc' },
    });

    const hasNextPage = leads.length > limit;
    const items = hasNextPage ? leads.slice(0, limit) : leads;
    const nextCursor = hasNextPage ? items[items.length - 1].id : null;

    return res.json({ items, nextCursor });
  } catch (err) {
    next(err);
  }
}

export async function createLead(req: Request, res: Response, next: NextFunction) {
  try {
    const data = createLeadSchema.parse(req.body);
    if (data.assignedToId) await assertUserInOrg(data.assignedToId, req.organizationId!);

    const lead = await prisma.lead.create({
      data: {
        organizationId: req.organizationId!,
        assignedToId: data.assignedToId || req.user!.userId,
        name: data.name,
        email: data.email,
        company: data.company,
        status: data.status ?? LeadStatus.NEW,
      },
      include: { assignedTo: { select: { id: true, fullName: true, email: true } } },
    });
    return res.status(201).json({ lead });
  } catch (err) {
    next(err);
  }
}

export async function updateLead(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const data = updateLeadSchema.parse(req.body);

    const existing = await prisma.lead.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!existing) throw new AppError('Lead not found.', 404);

    if (req.user!.role === Role.SALES_REP && existing.assignedToId !== req.user!.userId) {
      throw new AppError('You can only edit leads assigned to you.', 403);
    }

    if (data.assignedToId) await assertUserInOrg(data.assignedToId, req.organizationId!);

    const lead = await prisma.lead.update({
      where: { id: existing.id },
      data: {
        ...data,
        ...(data.assignedToId !== undefined ? { assignedToId: data.assignedToId || null } : {}),
      },
      include: { assignedTo: { select: { id: true, fullName: true, email: true } } },
    });
    return res.json({ lead });
  } catch (err) {
    next(err);
  }
}

export async function convertLeadToDeal(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const body = convertLeadSchema.parse(req.body);

    const lead = await prisma.lead.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!lead) throw new AppError('Lead not found.', 404);

    const countInStage = await prisma.deal.count({
      where: { organizationId: req.organizationId!, stage: body.stage },
    });

    const result = await prisma.$transaction(async (tx) => {
      const deal = await tx.deal.create({
        data: {
          organizationId: req.organizationId!,
          leadId: lead.id,
          ownerId: req.user!.userId,
          title: body.title || `${lead.company} — ${lead.name}`,
          value: body.value,
          stage: body.stage,
          position: countInStage,
        },
        include: {
          owner: { select: { id: true, fullName: true } },
          lead: { select: { id: true, name: true, company: true } },
          activities: true,
        },
      });

      const updatedLead = await tx.lead.update({
        where: { id: lead.id },
        data: { status: LeadStatus.QUALIFIED },
        include: { assignedTo: { select: { id: true, fullName: true, email: true } } },
      });

      await tx.activity.create({
        data: {
          organizationId: req.organizationId!,
          dealId: deal.id,
          userId: req.user!.userId,
          type: ActivityType.NOTE,
          content: `Converted from lead ${lead.name} (${lead.company}).`,
        },
      });

      return { deal, lead: updatedLead };
    });

    await invalidateOrgAnalyticsCache(req.organizationId!);
    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function deleteLead(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const existing = await prisma.lead.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!existing) throw new AppError('Lead not found.', 404);

    await prisma.lead.delete({ where: { id: existing.id } });
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
}
