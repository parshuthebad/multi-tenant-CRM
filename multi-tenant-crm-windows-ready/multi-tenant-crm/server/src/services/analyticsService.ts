import { DealStage, LeadStatus, TaskStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { redis } from '../config/redis';

const CACHE_TTL_SECONDS = 60;

export async function getOrgAnalyticsSummary(organizationId: string) {
  const cacheKey = `analytics:summary:${organizationId}`;

  try {
    const cached = await redis.get(cacheKey);
    if (cached) return { ...JSON.parse(cached), cached: true };
  } catch {
    // Fallback to DB
  }

  const [
    grouped,
    leadsGrouped,
    tasksGrouped,
    companiesCount,
    contactsCount,
    recentActivities,
    upcomingTasks,
  ] = await Promise.all([
    prisma.deal.groupBy({
      by: ['stage'],
      where: { organizationId },
      _count: { _all: true },
      _sum: { value: true },
    }),
    prisma.lead.groupBy({
      by: ['status'],
      where: { organizationId },
      _count: { _all: true },
    }),
    prisma.task.groupBy({
      by: ['status'],
      where: { organizationId },
      _count: { _all: true },
    }),
    prisma.company.count({ where: { organizationId } }),
    prisma.contact.count({ where: { organizationId } }),
    prisma.activity.findMany({
      where: { organizationId },
      include: {
        user: { select: { fullName: true } },
        deal: { select: { title: true, stage: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
    }),
    prisma.task.findMany({
      where: { organizationId, status: { not: TaskStatus.DONE } },
      include: {
        assignedTo: { select: { fullName: true } },
        deal: { select: { title: true } },
      },
      orderBy: { dueDate: 'asc' },
      take: 5,
    }),
  ]);

  const stageOrder: DealStage[] = [
    DealStage.LEAD,
    DealStage.CONTACTED,
    DealStage.PROPOSAL,
    DealStage.NEGOTIATION,
    DealStage.CLOSED_WON,
  ];

  const byStageMap: Record<string, { stage: string; count: number; totalValue: number }> = {};
  for (const stage of stageOrder) {
    byStageMap[stage] = { stage, count: 0, totalValue: 0 };
  }

  let totalDeals = 0;
  let totalPipelineValue = 0;
  let closedWonValue = 0;
  let closedWonCount = 0;

  for (const row of grouped) {
    const count = row._count._all;
    const totalValue = Number(row._sum.value ?? 0);
    byStageMap[row.stage] = { stage: row.stage, count, totalValue };
    totalDeals += count;
    if (row.stage === DealStage.CLOSED_WON) {
      closedWonValue += totalValue;
      closedWonCount += count;
    } else {
      totalPipelineValue += totalValue;
    }
  }

  const leadOrder: LeadStatus[] = [LeadStatus.NEW, LeadStatus.CONTACTED, LeadStatus.QUALIFIED, LeadStatus.LOST];
  const leadMap: Record<string, number> = {};
  let totalLeads = 0;
  for (const row of leadsGrouped) {
    leadMap[row.status] = row._count._all;
    totalLeads += row._count._all;
  }
  const leadsByStatus = leadOrder.map((status) => ({
    status,
    count: leadMap[status] ?? 0,
  }));

  let openTasks = 0;
  let completedTasks = 0;
  for (const row of tasksGrouped) {
    if (row.status === TaskStatus.DONE) completedTasks += row._count._all;
    else openTasks += row._count._all;
  }

  const mrr = Math.round((closedWonValue / 12) * 100) / 100;
  const winRate = totalDeals > 0 ? Math.round((closedWonCount / totalDeals) * 1000) / 10 : 0;

  const summary = {
    mrr,
    totalPipelineValue,
    closedWonValue,
    activeDeals: totalDeals - closedWonCount,
    winRate,
    dealsByStage: stageOrder.map((s) => byStageMap[s]),
    leadsByStatus,
    totals: {
      companies: companiesCount,
      contacts: contactsCount,
      leads: totalLeads,
      openTasks,
      completedTasks,
    },
    recentActivities,
    upcomingTasks,
  };

  try {
    await redis.set(cacheKey, JSON.stringify(summary), 'EX', CACHE_TTL_SECONDS);
  } catch {
    // Non-fatal
  }

  return { ...summary, cached: false };
}

export async function invalidateOrgAnalyticsCache(organizationId: string) {
  try {
    await redis.del(`analytics:summary:${organizationId}`);
  } catch {
    // Non-fatal
  }
}
