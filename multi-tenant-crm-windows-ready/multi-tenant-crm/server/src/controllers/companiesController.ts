import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';

const uuidSchema = z.string().uuid('Invalid UUID format');

const createCompanySchema = z.object({
  name: z.string().min(2).max(150),
  industry: z.string().min(1).max(80).default('Technology'),
  website: z.string().url().or(z.literal('')).optional().nullable(),
  size: z.string().max(40).optional().nullable(),
  annualRevenue: z.coerce.number().nonnegative().optional().nullable(),
  phone: z.string().max(40).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
});

const updateCompanySchema = createCompanySchema.partial();

export async function listCompanies(req: Request, res: Response, next: NextFunction) {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const industry = typeof req.query.industry === 'string' ? req.query.industry.trim() : '';

    const companies = await prisma.company.findMany({
      where: {
        organizationId: req.organizationId!,
        ...(industry && industry !== 'ALL' ? { industry } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { industry: { contains: search, mode: 'insensitive' } },
                { city: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        _count: { select: { contacts: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ companies });
  } catch (err) {
    next(err);
  }
}

export async function createCompany(req: Request, res: Response, next: NextFunction) {
  try {
    const data = createCompanySchema.parse(req.body);
    const company = await prisma.company.create({
      data: {
        organizationId: req.organizationId!,
        name: data.name,
        industry: data.industry,
        website: data.website || null,
        size: data.size || null,
        annualRevenue: data.annualRevenue ?? null,
        phone: data.phone || null,
        city: data.city || null,
      },
      include: { _count: { select: { contacts: true } } },
    });
    return res.status(201).json({ company });
  } catch (err) {
    next(err);
  }
}

export async function updateCompany(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const data = updateCompanySchema.parse(req.body);

    const existing = await prisma.company.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!existing) throw new AppError('Company not found.', 404);

    const company = await prisma.company.update({
      where: { id: existing.id },
      data: {
        ...data,
        website: data.website === '' ? null : data.website,
      },
      include: { _count: { select: { contacts: true } } },
    });
    return res.json({ company });
  } catch (err) {
    next(err);
  }
}

export async function deleteCompany(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const existing = await prisma.company.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!existing) throw new AppError('Company not found.', 404);

    await prisma.company.delete({ where: { id: existing.id } });
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
}
