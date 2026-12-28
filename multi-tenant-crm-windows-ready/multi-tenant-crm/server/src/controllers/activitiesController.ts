import { Request, Response, NextFunction } from 'express';
import { ActivityType } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';

const uuidSchema = z.string().uuid('Invalid UUID format');

const createActivitySchema = z.object({
  dealId: z.string().uuid(),
  type: z.enum([ActivityType.NOTE, ActivityType.CALL, ActivityType.EMAIL]),
  content: z.string().min(1).max(1000),
});

const updateActivitySchema = z.object({
  type: z.enum([ActivityType.NOTE, ActivityType.CALL, ActivityType.EMAIL]).optional(),
  content: z.string().min(1).max(1000).optional(),
});

export async function listActivities(req: Request, res: Response, next: NextFunction) {
  try {
    const type = typeof req.query.type === 'string' && req.query.type !== 'ALL'
      ? z.nativeEnum(ActivityType).parse(req.query.type)
      : undefined;
    const limit = Math.min(Number(req.query.limit) || 50, 100);

    const activities = await prisma.activity.findMany({
      where: {
        organizationId: req.organizationId!,
        ...(type ? { type } : {}),
      },
      include: {
        user: { select: { id: true, fullName: true, role: true } },
        deal: { select: { id: true, title: true, value: true, stage: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return res.json({ activities });
  } catch (err) {
    next(err);
  }
}

export async function createActivity(req: Request, res: Response, next: NextFunction) {
  try {
    const data = createActivitySchema.parse(req.body);
    const deal = await prisma.deal.findFirst({
      where: { id: data.dealId, organizationId: req.organizationId! },
      select: { id: true },
    });
    if (!deal) throw new AppError('Deal not found in your organization.', 404);

    const activity = await prisma.activity.create({
      data: {
        organizationId: req.organizationId!,
        dealId: deal.id,
        userId: req.user!.userId,
        type: data.type,
        content: data.content,
      },
      include: {
        user: { select: { id: true, fullName: true, role: true } },
        deal: { select: { id: true, title: true, value: true, stage: true } },
      },
    });

    return res.status(201).json({ activity });
  } catch (err) {
    next(err);
  }
}

export async function updateActivity(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const data = updateActivitySchema.parse(req.body);

    const existing = await prisma.activity.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!existing) throw new AppError('Activity not found.', 404);

    const activity = await prisma.activity.update({
      where: { id: existing.id },
      data: {
        ...(data.type !== undefined ? { type: data.type } : {}),
        ...(data.content !== undefined ? { content: data.content } : {}),
      },
      include: {
        user: { select: { id: true, fullName: true, role: true } },
        deal: { select: { id: true, title: true, value: true, stage: true } },
      },
    });

    return res.json({ activity });
  } catch (err) {
    next(err);
  }
}

export async function deleteActivity(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const existing = await prisma.activity.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!existing) throw new AppError('Activity not found.', 404);

    await prisma.activity.delete({ where: { id: existing.id } });
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
}
