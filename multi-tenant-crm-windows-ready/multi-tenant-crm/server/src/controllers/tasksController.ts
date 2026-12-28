import { Request, Response, NextFunction } from 'express';
import { TaskPriority, TaskStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';

const uuidSchema = z.string().uuid('Invalid UUID format');

const createTaskSchema = z.object({
  title: z.string().min(2).max(160),
  description: z.string().max(1000).optional().nullable(),
  priority: z.nativeEnum(TaskPriority).default(TaskPriority.MEDIUM),
  status: z.nativeEnum(TaskStatus).default(TaskStatus.TODO),
  dueDate: z.string().optional().nullable(),
  assignedToId: z.string().uuid().optional().nullable().or(z.literal('')),
  dealId: z.string().uuid().optional().nullable().or(z.literal('')),
  leadId: z.string().uuid().optional().nullable().or(z.literal('')),
});

const updateTaskSchema = createTaskSchema.partial();

export async function listTasks(req: Request, res: Response, next: NextFunction) {
  try {
    const status = typeof req.query.status === 'string' && req.query.status !== 'ALL'
      ? z.nativeEnum(TaskStatus).parse(req.query.status)
      : undefined;
    const priority = typeof req.query.priority === 'string' && req.query.priority !== 'ALL'
      ? z.nativeEnum(TaskPriority).parse(req.query.priority)
      : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const tasks = await prisma.task.findMany({
      where: {
        organizationId: req.organizationId!,
        ...(status ? { status } : {}),
        ...(priority ? { priority } : {}),
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        assignedTo: { select: { id: true, fullName: true } },
        deal: { select: { id: true, title: true, stage: true } },
        lead: { select: { id: true, name: true, company: true } },
      },
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
    });

    return res.json({ tasks });
  } catch (err) {
    next(err);
  }
}

export async function createTask(req: Request, res: Response, next: NextFunction) {
  try {
    const data = createTaskSchema.parse(req.body);
    const assignedToId = data.assignedToId || req.user!.userId;
    const dealId = data.dealId || null;
    const leadId = data.leadId || null;

    if (dealId) {
      const deal = await prisma.deal.findFirst({ where: { id: dealId, organizationId: req.organizationId! }, select: { id: true } });
      if (!deal) throw new AppError('Deal does not belong to your organization.', 400);
    }
    if (leadId) {
      const lead = await prisma.lead.findFirst({ where: { id: leadId, organizationId: req.organizationId! }, select: { id: true } });
      if (!lead) throw new AppError('Lead does not belong to your organization.', 400);
    }
    if (data.assignedToId) {
      const user = await prisma.user.findFirst({ where: { id: data.assignedToId, organizationId: req.organizationId! }, select: { id: true } });
      if (!user) throw new AppError('Assigned user does not belong to your organization.', 400);
    }

    const task = await prisma.task.create({
      data: {
        organizationId: req.organizationId!,
        assignedToId,
        dealId,
        leadId,
        title: data.title,
        description: data.description || null,
        priority: data.priority,
        status: data.status,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
      },
      include: {
        assignedTo: { select: { id: true, fullName: true } },
        deal: { select: { id: true, title: true, stage: true } },
        lead: { select: { id: true, name: true, company: true } },
      },
    });

    return res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
}

export async function updateTask(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const data = updateTaskSchema.parse(req.body);

    const existing = await prisma.task.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!existing) throw new AppError('Task not found.', 404);

    if (data.dealId) {
      const deal = await prisma.deal.findFirst({ where: { id: data.dealId, organizationId: req.organizationId! }, select: { id: true } });
      if (!deal) throw new AppError('Deal does not belong to your organization.', 400);
    }
    if (data.leadId) {
      const lead = await prisma.lead.findFirst({ where: { id: data.leadId, organizationId: req.organizationId! }, select: { id: true } });
      if (!lead) throw new AppError('Lead does not belong to your organization.', 400);
    }
    if (data.assignedToId) {
      const user = await prisma.user.findFirst({ where: { id: data.assignedToId, organizationId: req.organizationId! }, select: { id: true } });
      if (!user) throw new AppError('Assigned user does not belong to your organization.', 400);
    }

    const task = await prisma.task.update({
      where: { id: existing.id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.description !== undefined ? { description: data.description || null } : {}),
        ...(data.priority !== undefined ? { priority: data.priority } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.dueDate !== undefined ? { dueDate: data.dueDate ? new Date(data.dueDate) : null } : {}),
        ...(data.assignedToId !== undefined ? { assignedToId: data.assignedToId || null } : {}),
        ...(data.dealId !== undefined ? { dealId: data.dealId || null } : {}),
        ...(data.leadId !== undefined ? { leadId: data.leadId || null } : {}),
      },
      include: {
        assignedTo: { select: { id: true, fullName: true } },
        deal: { select: { id: true, title: true, stage: true } },
        lead: { select: { id: true, name: true, company: true } },
      },
    });

    return res.json({ task });
  } catch (err) {
    next(err);
  }
}

export async function deleteTask(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const existing = await prisma.task.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!existing) throw new AppError('Task not found.', 404);

    await prisma.task.delete({ where: { id: existing.id } });
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
}
