import { Request, Response, NextFunction } from 'express';
import { ActivityType, DealStage } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import { invalidateOrgAnalyticsCache } from '../services/analyticsService';

const uuidSchema = z.string().uuid('Invalid UUID format');

const createDealSchema = z.object({
  title: z.string().min(2).max(150),
  value: z.coerce.number().nonnegative(),
  stage: z.nativeEnum(DealStage).optional(),
  leadId: z.string().uuid().optional().or(z.literal('')),
});

const updateDealSchema = createDealSchema.partial();

const updateStageSchema = z.object({
  stage: z.nativeEnum(DealStage),
  position: z.number().int().min(0),
});

const createActivitySchema = z.object({
  type: z.enum([ActivityType.NOTE, ActivityType.CALL, ActivityType.EMAIL]),
  content: z.string().min(1).max(1000),
});

export async function listDeals(req: Request, res: Response, next: NextFunction) {
  try {
    const deals = await prisma.deal.findMany({
      where: { organizationId: req.organizationId! },
      include: {
        owner: { select: { id: true, fullName: true } },
        lead: { select: { id: true, name: true, company: true } },
        activities: {
          include: { user: { select: { fullName: true } } },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
      orderBy: [{ stage: 'asc' }, { position: 'asc' }],
    });

    const grouped: Record<DealStage, typeof deals> = {
      LEAD: [],
      CONTACTED: [],
      PROPOSAL: [],
      NEGOTIATION: [],
      CLOSED_WON: [],
    };
    for (const deal of deals) grouped[deal.stage].push(deal);

    return res.json({ deals, grouped });
  } catch (err) {
    next(err);
  }
}

export async function createDeal(req: Request, res: Response, next: NextFunction) {
  try {
    const data = createDealSchema.parse(req.body);
    const stage = data.stage ?? DealStage.LEAD;

    if (data.leadId) {
      const lead = await prisma.lead.findFirst({
        where: { id: data.leadId, organizationId: req.organizationId! },
        select: { id: true },
      });
      if (!lead) throw new AppError('Lead does not belong to your organization.', 400);
    }

    const countInStage = await prisma.deal.count({
      where: { organizationId: req.organizationId!, stage },
    });

    const deal = await prisma.deal.create({
      data: {
        organizationId: req.organizationId!,
        ownerId: req.user!.userId,
        leadId: data.leadId,
        title: data.title,
        value: data.value,
        stage,
        position: countInStage,
      },
      include: {
        owner: { select: { id: true, fullName: true } },
        lead: { select: { id: true, name: true, company: true } },
        activities: true,
      },
    });

    await invalidateOrgAnalyticsCache(req.organizationId!);
    return res.status(201).json({ deal });
  } catch (err) {
    next(err);
  }
}

export async function updateDeal(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const data = updateDealSchema.parse(req.body);

    const existing = await prisma.deal.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!existing) throw new AppError('Deal not found.', 404);

    if (data.leadId) {
      const lead = await prisma.lead.findFirst({
        where: { id: data.leadId, organizationId: req.organizationId! },
        select: { id: true },
      });
      if (!lead) throw new AppError('Lead does not belong to your organization.', 400);
    }

    const updated = await prisma.deal.update({
      where: { id: existing.id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.value !== undefined ? { value: data.value } : {}),
        ...(data.stage !== undefined ? { stage: data.stage } : {}),
        ...(data.leadId !== undefined ? { leadId: data.leadId || null } : {}),
      },
      include: {
        owner: { select: { id: true, fullName: true } },
        lead: { select: { id: true, name: true, company: true } },
        activities: {
          include: { user: { select: { fullName: true } } },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    await invalidateOrgAnalyticsCache(req.organizationId!);
    return res.json({ deal: updated });
  } catch (err) {
    next(err);
  }
}

export async function updateDealStage(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const { stage, position } = updateStageSchema.parse(req.body);

    const existing = await prisma.deal.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!existing) throw new AppError('Deal not found.', 404);

    const updatedDeal = await prisma.$transaction(async (tx) => {
      const deal = await tx.deal.update({ where: { id: existing.id }, data: { stage, position } });
      if (existing.stage !== stage) {
        await tx.activity.create({
          data: {
            organizationId: req.organizationId!,
            dealId: deal.id,
            userId: req.user!.userId,
            type: ActivityType.STAGE_CHANGE,
            content: `Moved deal from ${existing.stage} to ${stage}`,
          },
        });
      }
      return deal;
    });

    await invalidateOrgAnalyticsCache(req.organizationId!);
    return res.json({ deal: updatedDeal });
  } catch (err) {
    next(err);
  }
}

export async function addDealActivity(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const data = createActivitySchema.parse(req.body);

    const deal = await prisma.deal.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!deal) throw new AppError('Deal not found.', 404);

    const activity = await prisma.activity.create({
      data: {
        organizationId: req.organizationId!,
        dealId: deal.id,
        userId: req.user!.userId,
        type: data.type,
        content: data.content,
      },
      include: { user: { select: { fullName: true } } },
    });

    return res.status(201).json({ activity });
  } catch (err) {
    next(err);
  }
}

export async function deleteDeal(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const existing = await prisma.deal.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!existing) throw new AppError('Deal not found.', 404);

    await prisma.deal.delete({ where: { id: existing.id } });
    await invalidateOrgAnalyticsCache(req.organizationId!);
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
}
