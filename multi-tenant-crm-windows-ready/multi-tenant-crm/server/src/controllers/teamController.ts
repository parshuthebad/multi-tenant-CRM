import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import { recordAuditLog } from '../services/auditService';

const inviteSchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum([Role.MANAGER, Role.SALES_REP]),
});

const roleUpdateSchema = z.object({
  role: z.enum([Role.SUPER_ADMIN, Role.MANAGER, Role.SALES_REP]),
});

const updateMemberSchema = z.object({
  fullName: z.string().min(2).max(100).optional(),
  email: z.string().email().optional(),
  role: z.enum([Role.SUPER_ADMIN, Role.MANAGER, Role.SALES_REP]).optional(),
});

const uuidSchema = z.string().uuid('Invalid UUID format');

export async function listTeam(req: Request, res: Response, next: NextFunction) {
  try {
    const members = await prisma.user.findMany({
      where: { organizationId: req.organizationId! },
      select: { id: true, fullName: true, email: true, role: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });
    return res.json({ members });
  } catch (err) {
    next(err);
  }
}

export async function inviteMember(req: Request, res: Response, next: NextFunction) {
  try {
    const data = inviteSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw new AppError('A user with this email already exists.', 409);

    const passwordHash = await bcrypt.hash(data.password, 10);
    const member = await prisma.user.create({
      data: {
        organizationId: req.organizationId!,
        fullName: data.fullName,
        email: data.email,
        passwordHash,
        role: data.role,
      },
      select: { id: true, fullName: true, email: true, role: true, createdAt: true },
    });
    return res.status(201).json({ member });
  } catch (err) {
    next(err);
  }
}

export async function updateMemberRole(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const { role } = roleUpdateSchema.parse(req.body);

    const existing = await prisma.user.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!existing) throw new AppError('Team member not found.', 404);
    if (existing.id === req.user!.userId && role !== Role.SUPER_ADMIN) {
      throw new AppError('You cannot demote yourself.', 400);
    }

    const member = await prisma.user.update({
      where: { id: existing.id },
      data: { role },
      select: { id: true, fullName: true, email: true, role: true, createdAt: true },
    });
    await recordAuditLog({
      organizationId: req.organizationId!,
      userId: req.user!.userId,
      action: 'MEMBER_ROLE_UPDATED',
      resource: 'User',
      resourceId: existing.id,
      ipAddress: req.ip,
      details: `Changed ${existing.email} role from ${existing.role} to ${role}`,
    });
    return res.json({ member });
  } catch (err) {
    next(err);
  }
}

export async function updateMember(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const data = updateMemberSchema.parse(req.body);

    const existing = await prisma.user.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!existing) throw new AppError('Team member not found.', 404);
    if (existing.id === req.user!.userId && data.role && data.role !== Role.SUPER_ADMIN) {
      throw new AppError('You cannot demote yourself.', 400);
    }
    if (data.email && data.email !== existing.email) {
      const taken = await prisma.user.findUnique({ where: { email: data.email } });
      if (taken) throw new AppError('A user with this email already exists.', 409);
    }

    const member = await prisma.user.update({
      where: { id: existing.id },
      data: {
        ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.role !== undefined ? { role: data.role } : {}),
      },
      select: { id: true, fullName: true, email: true, role: true, createdAt: true },
    });
    await recordAuditLog({
      organizationId: req.organizationId!,
      userId: req.user!.userId,
      action: 'MEMBER_UPDATED',
      resource: 'User',
      resourceId: existing.id,
      ipAddress: req.ip,
      details: `Updated member ${member.email} (${member.fullName}, ${member.role})`,
    });
    return res.json({ member });
  } catch (err) {
    next(err);
  }
}

export async function removeMember(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    if (id === req.user!.userId) {
      throw new AppError('You cannot remove your own account.', 400);
    }

    const existing = await prisma.user.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!existing) throw new AppError('Team member not found.', 404);

    await prisma.user.delete({ where: { id: existing.id } });
    await recordAuditLog({
      organizationId: req.organizationId!,
      userId: req.user!.userId,
      action: 'MEMBER_REMOVED',
      resource: 'User',
      resourceId: existing.id,
      ipAddress: req.ip,
      details: `Removed member ${existing.email} (${existing.role})`,
    });
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
}
