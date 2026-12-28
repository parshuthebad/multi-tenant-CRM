import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { getOrgAnalyticsSummary } from '../services/analyticsService';

function sanitizeCsvCell(value: string): string {
  const neutralized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export async function getSummary(req: Request, res: Response, next: NextFunction) {
  try {
    const summary = await getOrgAnalyticsSummary(req.organizationId!);
    return res.json(summary);
  } catch (err) {
    next(err);
  }
}

export async function exportDealsCsv(req: Request, res: Response, next: NextFunction) {
  try {
    const deals = await prisma.deal.findMany({
      where: { organizationId: req.organizationId! },
      include: { owner: { select: { fullName: true } } },
      orderBy: { updatedAt: 'desc' },
    });

    const header = 'ID,Title,Value,Stage,Owner,UpdatedAt';
    const rows = deals.map((d) =>
      [
        d.id,
        sanitizeCsvCell(d.title),
        Number(d.value).toFixed(2),
        d.stage,
        sanitizeCsvCell(d.owner.fullName),
        d.updatedAt.toISOString(),
      ].join(',')
    );

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="crm-deals-export.csv"');
    return res.send([header, ...rows].join('\n'));
  } catch (err) {
    next(err);
  }
}
