import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';

const uuidSchema = z.string().uuid('Invalid UUID format');

const createContactSchema = z.object({
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
  email: z.string().email(),
  phone: z.string().max(40).optional().nullable(),
  jobTitle: z.string().max(100).optional().nullable(),
  companyId: z.string().uuid().optional().nullable().or(z.literal('')),
  isPrimary: z.boolean().optional(),
  notes: z.string().max(1000).optional().nullable(),
});

const updateContactSchema = createContactSchema.partial();

async function assertCompanyInOrg(companyId: string, organizationId: string) {
  const company = await prisma.company.findFirst({
    where: { id: companyId, organizationId },
    select: { id: true },
  });
  if (!company) throw new AppError('Company does not belong to your organization.', 400);
}

export async function listContacts(req: Request, res: Response, next: NextFunction) {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const companyId = typeof req.query.companyId === 'string' && req.query.companyId.trim()
      ? uuidSchema.parse(req.query.companyId.trim())
      : undefined;

    const contacts = await prisma.contact.findMany({
      where: {
        organizationId: req.organizationId!,
        ...(companyId ? { companyId } : {}),
        ...(search
          ? {
              OR: [
                { firstName: { contains: search, mode: 'insensitive' } },
                { lastName: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { jobTitle: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: { company: { select: { id: true, name: true, industry: true } } },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }],
    });

    return res.json({ contacts });
  } catch (err) {
    next(err);
  }
}

export async function createContact(req: Request, res: Response, next: NextFunction) {
  try {
    const data = createContactSchema.parse(req.body);
    const normalizedCompanyId = data.companyId || null;
    if (normalizedCompanyId) await assertCompanyInOrg(normalizedCompanyId, req.organizationId!);

    const contact = await prisma.contact.create({
      data: {
        organizationId: req.organizationId!,
        companyId: normalizedCompanyId,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone || null,
        jobTitle: data.jobTitle || null,
        isPrimary: data.isPrimary ?? false,
        notes: data.notes || null,
      },
      include: { company: { select: { id: true, name: true, industry: true } } },
    });

    return res.status(201).json({ contact });
  } catch (err) {
    next(err);
  }
}

export async function updateContact(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const data = updateContactSchema.parse(req.body);

    const existing = await prisma.contact.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!existing) throw new AppError('Contact not found.', 404);

    const normalizedCompanyId = data.companyId === '' ? null : data.companyId;
    if (normalizedCompanyId) await assertCompanyInOrg(normalizedCompanyId, req.organizationId!);

    const contact = await prisma.contact.update({
      where: { id: existing.id },
      data: {
        ...data,
        ...(data.companyId !== undefined ? { companyId: normalizedCompanyId } : {}),
      },
      include: { company: { select: { id: true, name: true, industry: true } } },
    });

    return res.json({ contact });
  } catch (err) {
    next(err);
  }
}

export async function deleteContact(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuidSchema.parse(req.params.id);
    const existing = await prisma.contact.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!existing) throw new AppError('Contact not found.', 404);

    await prisma.contact.delete({ where: { id: existing.id } });
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
}
