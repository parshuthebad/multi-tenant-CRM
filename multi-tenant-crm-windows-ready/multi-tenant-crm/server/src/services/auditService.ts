import { prisma } from '../config/prisma';

export async function recordAuditLog(params: {
  organizationId: string;
  userId?: string;
  action: string;
  resource: string;
  resourceId?: string;
  ipAddress?: string;
  details?: string;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        organizationId: params.organizationId,
        userId: params.userId || null,
        action: params.action,
        resource: params.resource,
        resourceId: params.resourceId || null,
        ipAddress: params.ipAddress || null,
        details: params.details || null,
      },
    });
  } catch {
    // Non-fatal: never break main request flow
  }
}
