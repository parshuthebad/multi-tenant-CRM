import { PrismaClient, Plan, Role, LeadStatus, DealStage, ActivityType, TaskPriority, TaskStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seed...');

  await prisma.task.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.company.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.deal.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.webhookEvent.deleteMany();

  const demoPasswordHash = await bcrypt.hash('Password123!', 10);

  const acmeOrg = await prisma.organization.create({
    data: { name: 'Acme Corp', slug: 'acme-corp', plan: Plan.PRO },
  });

  const acmeAdmin = await prisma.user.create({
    data: {
      organizationId: acmeOrg.id,
      email: 'admin@acme.com',
      passwordHash: demoPasswordHash,
      fullName: 'Alice Carter',
      role: Role.SUPER_ADMIN,
    },
  });

  const acmeManager = await prisma.user.create({
    data: {
      organizationId: acmeOrg.id,
      email: 'manager@acme.com',
      passwordHash: demoPasswordHash,
      fullName: 'Marcus Vance',
      role: Role.MANAGER,
    },
  });

  const acmeRep = await prisma.user.create({
    data: {
      organizationId: acmeOrg.id,
      email: 'rep@acme.com',
      passwordHash: demoPasswordHash,
      fullName: 'Elena Rostova',
      role: Role.SALES_REP,
    },
  });

  const acmeLead1 = await prisma.lead.create({
    data: {
      organizationId: acmeOrg.id,
      assignedToId: acmeRep.id,
      name: "Liam O'Connor",
      email: 'liam@northstar.io',
      company: 'Northstar Logistics',
      status: LeadStatus.QUALIFIED,
    },
  });

  const acmeLead2 = await prisma.lead.create({
    data: {
      organizationId: acmeOrg.id,
      assignedToId: acmeRep.id,
      name: 'Priya Nair',
      email: 'priya@cloudscale.dev',
      company: 'CloudScale Systems',
      status: LeadStatus.CONTACTED,
    },
  });

  const acmeLead3 = await prisma.lead.create({
    data: {
      organizationId: acmeOrg.id,
      assignedToId: acmeManager.id,
      name: 'David Kim',
      email: 'dkim@fintechhub.com',
      company: 'FinTech Hub',
      status: LeadStatus.NEW,
    },
  });

  const acmeDeals = await Promise.all([
    prisma.deal.create({
      data: {
        organizationId: acmeOrg.id,
        leadId: acmeLead3.id,
        ownerId: acmeManager.id,
        title: 'FinTech Hub Annual Platform License',
        value: 24000.0,
        stage: DealStage.LEAD,
        position: 0,
      },
    }),
    prisma.deal.create({
      data: {
        organizationId: acmeOrg.id,
        leadId: acmeLead2.id,
        ownerId: acmeRep.id,
        title: 'CloudScale DevOps Seat Expansion',
        value: 18500.0,
        stage: DealStage.CONTACTED,
        position: 0,
      },
    }),
    prisma.deal.create({
      data: {
        organizationId: acmeOrg.id,
        leadId: acmeLead1.id,
        ownerId: acmeRep.id,
        title: 'Northstar Global Fleet CRM Rollout',
        value: 45000.0,
        stage: DealStage.PROPOSAL,
        position: 0,
      },
    }),
    prisma.deal.create({
      data: {
        organizationId: acmeOrg.id,
        leadId: acmeLead1.id,
        ownerId: acmeAdmin.id,
        title: 'Northstar Custom API Integration',
        value: 15000.0,
        stage: DealStage.NEGOTIATION,
        position: 0,
      },
    }),
    prisma.deal.create({
      data: {
        organizationId: acmeOrg.id,
        leadId: acmeLead2.id,
        ownerId: acmeRep.id,
        title: 'CloudScale Starter Enterprise Package',
        value: 32000.0,
        stage: DealStage.CLOSED_WON,
        position: 0,
      },
    }),
  ]);

  await prisma.activity.createMany({
    data: [
      {
        organizationId: acmeOrg.id,
        dealId: acmeDeals[2].id,
        userId: acmeRep.id,
        type: ActivityType.CALL,
        content: 'Completed discovery call with VP of Operations. Needs SSO and audit logs.',
      },
      {
        organizationId: acmeOrg.id,
        dealId: acmeDeals[2].id,
        userId: acmeManager.id,
        type: ActivityType.EMAIL,
        content: 'Sent revised Q3 pricing proposal with 10% annual discount.',
      },
      {
        organizationId: acmeOrg.id,
        dealId: acmeDeals[4].id,
        userId: acmeRep.id,
        type: ActivityType.STAGE_CHANGE,
        content: 'Moved deal from NEGOTIATION to CLOSED_WON after contract signature.',
      },
    ],
  });

  const apexOrg = await prisma.organization.create({
    data: { name: 'Apex Ltd', slug: 'apex-ltd', plan: Plan.FREE },
  });

  const apexAdmin = await prisma.user.create({
    data: {
      organizationId: apexOrg.id,
      email: 'admin@apex.com',
      passwordHash: demoPasswordHash,
      fullName: 'Jordan Brooks',
      role: Role.SUPER_ADMIN,
    },
  });

  const apexRep = await prisma.user.create({
    data: {
      organizationId: apexOrg.id,
      email: 'rep@apex.com',
      passwordHash: demoPasswordHash,
      fullName: 'Sophia Chen',
      role: Role.SALES_REP,
    },
  });

  const apexLead1 = await prisma.lead.create({
    data: {
      organizationId: apexOrg.id,
      assignedToId: apexRep.id,
      name: 'Carlos Mendez',
      email: 'carlos@veridian.co',
      company: 'Veridian Retail',
      status: LeadStatus.QUALIFIED,
    },
  });

  const apexDeal1 = await prisma.deal.create({
    data: {
      organizationId: apexOrg.id,
      leadId: apexLead1.id,
      ownerId: apexRep.id,
      title: 'Veridian POS Analytics Add-on',
      value: 12000.0,
      stage: DealStage.PROPOSAL,
      position: 0,
    },
  });

  await prisma.deal.create({
    data: {
      organizationId: apexOrg.id,
      leadId: apexLead1.id,
      ownerId: apexAdmin.id,
      title: 'Veridian Annual Support Retainer',
      value: 9500.0,
      stage: DealStage.CLOSED_WON,
      position: 0,
    },
  });

  await prisma.activity.create({
    data: {
      organizationId: apexOrg.id,
      dealId: apexDeal1.id,
      userId: apexRep.id,
      type: ActivityType.NOTE,
      content: 'Client requested a live sandbox demo next Tuesday.',
    },
  });

  // --- Acme Companies, Contacts & Tasks ---
  const [northstar, cloudscale, fintechHub] = await Promise.all([
    prisma.company.create({
      data: {
        organizationId: acmeOrg.id,
        name: 'Northstar Logistics',
        industry: 'Logistics',
        website: 'https://northstar.io',
        size: '250-500',
        annualRevenue: 42000000,
        phone: '+1-415-555-0142',
        city: 'San Francisco, CA',
      },
    }),
    prisma.company.create({
      data: {
        organizationId: acmeOrg.id,
        name: 'CloudScale Systems',
        industry: 'Cloud Infrastructure',
        website: 'https://cloudscale.dev',
        size: '100-250',
        annualRevenue: 18500000,
        phone: '+1-206-555-0188',
        city: 'Seattle, WA',
      },
    }),
    prisma.company.create({
      data: {
        organizationId: acmeOrg.id,
        name: 'FinTech Hub',
        industry: 'Financial Services',
        website: 'https://fintechhub.com',
        size: '50-100',
        annualRevenue: 9800000,
        phone: '+1-212-555-0194',
        city: 'New York, NY',
      },
    }),
  ]);

  await prisma.contact.createMany({
    data: [
      {
        organizationId: acmeOrg.id,
        companyId: northstar.id,
        firstName: 'Liam',
        lastName: "O'Connor",
        email: 'liam@northstar.io',
        phone: '+1-415-555-0143',
        jobTitle: 'VP of Operations',
        isPrimary: true,
        notes: 'Key executive sponsor for fleet CRM rollout.',
      },
      {
        organizationId: acmeOrg.id,
        companyId: cloudscale.id,
        firstName: 'Priya',
        lastName: 'Nair',
        email: 'priya@cloudscale.dev',
        phone: '+1-206-555-0189',
        jobTitle: 'Director of Engineering',
        isPrimary: true,
        notes: 'Prefers async email follow-ups with technical docs.',
      },
      {
        organizationId: acmeOrg.id,
        companyId: fintechHub.id,
        firstName: 'David',
        lastName: 'Kim',
        email: 'dkim@fintechhub.com',
        phone: '+1-212-555-0195',
        jobTitle: 'Head of Revenue Ops',
        isPrimary: true,
        notes: 'Evaluating annual platform license for Q1.',
      },
    ],
  });

  const tomorrow = new Date(Date.now() + 86400000);
  const nextWeek = new Date(Date.now() + 5 * 86400000);
  const yesterday = new Date(Date.now() - 86400000);

  await prisma.task.createMany({
    data: [
      {
        organizationId: acmeOrg.id,
        assignedToId: acmeRep.id,
        dealId: acmeDeals[2].id,
        leadId: acmeLead1.id,
        title: 'Send SSO & Security Whitepaper to Northstar',
        description: 'Include SOC 2 summary and SAML integration guide.',
        priority: TaskPriority.HIGH,
        status: TaskStatus.TODO,
        dueDate: tomorrow,
      },
      {
        organizationId: acmeOrg.id,
        assignedToId: acmeManager.id,
        dealId: acmeDeals[0].id,
        leadId: acmeLead3.id,
        title: 'Schedule Discovery Call with FinTech Hub',
        description: 'Confirm attendees from Finance and RevOps teams.',
        priority: TaskPriority.URGENT,
        status: TaskStatus.IN_PROGRESS,
        dueDate: yesterday,
      },
      {
        organizationId: acmeOrg.id,
        assignedToId: acmeAdmin.id,
        dealId: acmeDeals[3].id,
        title: 'Finalize Custom API SLA Terms',
        description: 'Legal review before sending final order form.',
        priority: TaskPriority.MEDIUM,
        status: TaskStatus.TODO,
        dueDate: nextWeek,
      },
      {
        organizationId: acmeOrg.id,
        assignedToId: acmeRep.id,
        dealId: acmeDeals[4].id,
        title: 'Kickoff Onboarding for CloudScale',
        description: 'Hand off signed deal to customer success.',
        priority: TaskPriority.LOW,
        status: TaskStatus.DONE,
        dueDate: yesterday,
      },
    ],
  });

  // --- Apex Company, Contact & Task ---
  const veridian = await prisma.company.create({
    data: {
      organizationId: apexOrg.id,
      name: 'Veridian Retail',
      industry: 'Retail',
      website: 'https://veridian.co',
      size: '50-100',
      annualRevenue: 6200000,
      city: 'Austin, TX',
    },
  });

  await prisma.contact.create({
    data: {
      organizationId: apexOrg.id,
      companyId: veridian.id,
      firstName: 'Carlos',
      lastName: 'Mendez',
      email: 'carlos@veridian.co',
      jobTitle: 'Operations Manager',
      isPrimary: true,
    },
  });

  await prisma.task.create({
    data: {
      organizationId: apexOrg.id,
      assignedToId: apexRep.id,
      dealId: apexDeal1.id,
      leadId: apexLead1.id,
      title: 'Prepare Live Sandbox Demo for Veridian',
      priority: TaskPriority.HIGH,
      status: TaskStatus.TODO,
      dueDate: tomorrow,
    },
  });

  console.log('Seed completed! Demo password for all accounts: Password123!');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
