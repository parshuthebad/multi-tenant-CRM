import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';
import { redis } from '../src/config/redis';

describe('Multi-Tenant Isolation & RBAC Security Suite', () => {
  let acmeAdminToken = '';
  let acmeRepToken = '';
  let apexAdminToken = '';
  let apexDealId = '';
  let acmeOrgId = '';
  let apexOrgId = '';

  beforeAll(async () => {
    const acmeAdminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@acme.com', password: 'Password123!' });
    acmeAdminToken = acmeAdminRes.body.accessToken;
    acmeOrgId = acmeAdminRes.body.user.organizationId;

    const acmeRepRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'rep@acme.com', password: 'Password123!' });
    acmeRepToken = acmeRepRes.body.accessToken;

    const apexAdminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@apex.com', password: 'Password123!' });
    apexAdminToken = apexAdminRes.body.accessToken;
    apexOrgId = apexAdminRes.body.user.organizationId;

    const apexDealsRes = await request(app)
      .get('/api/deals')
      .set('Authorization', `Bearer ${apexAdminToken}`);
    apexDealId = apexDealsRes.body.deals[0].id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
    redis.disconnect();
  });

  it('1. GET /api/deals returns ONLY deals belonging to the authenticated tenant', async () => {
    const res = await request(app).get('/api/deals').set('Authorization', `Bearer ${acmeAdminToken}`);
    expect(res.status).toBe(200);
    for (const deal of res.body.deals) {
      expect(deal.organizationId).toBe(acmeOrgId);
      expect(deal.id).not.toBe(apexDealId);
    }
  });

  it('2. Cross-tenant mutation blocked: Acme Admin CANNOT move Apex Ltd deal stage', async () => {
    const res = await request(app)
      .patch(`/api/deals/${apexDealId}/stage`)
      .set('Authorization', `Bearer ${acmeAdminToken}`)
      .send({ stage: 'CLOSED_WON', position: 0 });
    expect(res.status).toBe(404);
  });

  it('3. Cross-tenant activity blocked: Acme Admin CANNOT log notes on Apex Ltd deal', async () => {
    const res = await request(app)
      .post(`/api/deals/${apexDealId}/activities`)
      .set('Authorization', `Bearer ${acmeAdminToken}`)
      .send({ type: 'NOTE', content: 'Unauthorized note' });
    expect(res.status).toBe(404);
  });

  it('4. Spoofed organizationId in req.body is stripped by tenantGuard', async () => {
    const res = await request(app)
      .post('/api/leads')
      .set('Authorization', `Bearer ${acmeAdminToken}`)
      .send({
        name: 'Spoof Test Lead',
        email: `spoof-${Date.now()}@test.com`,
        company: 'Spoof Corp',
        organizationId: apexOrgId,
      });
    expect(res.status).toBe(201);
    expect(res.body.lead.organizationId).toBe(acmeOrgId);
    await prisma.lead.delete({ where: { id: res.body.lead.id } });
  });

  it('5. RBAC enforced: SALES_REP cannot access Team Management or Stripe Billing', async () => {
    const teamRes = await request(app).get('/api/team').set('Authorization', `Bearer ${acmeRepToken}`);
    expect(teamRes.status).toBe(403);
    const billingRes = await request(app).post('/api/billing/create-checkout').set('Authorization', `Bearer ${acmeRepToken}`);
    expect(billingRes.status).toBe(403);
  });

  it('6. Cross-tenant FK IDOR blocked: Acme Admin CANNOT link a deal to an Apex Ltd lead', async () => {
    const apexLeads = await request(app).get('/api/leads').set('Authorization', `Bearer ${apexAdminToken}`);
    const apexLeadId = apexLeads.body.items[0].id;
    const res = await request(app)
      .post('/api/deals')
      .set('Authorization', `Bearer ${acmeAdminToken}`)
      .send({ title: 'IDOR Link Attempt', value: 5000, leadId: apexLeadId });
    expect(res.status).toBe(400);
  });

  it('7. Malformed UUID path parameter returns 400 (never 500)', async () => {
    const res = await request(app).delete('/api/deals/not-a-valid-uuid').set('Authorization', `Bearer ${acmeAdminToken}`);
    expect(res.status).toBe(400);
  });

  it('8. CSV export neutralizes formula injection payloads', async () => {
    const createRes = await request(app)
      .post('/api/deals')
      .set('Authorization', `Bearer ${acmeAdminToken}`)
      .send({ title: '=HYPERLINK("http://evil.com","Click")', value: 100 });
    const createdId = createRes.body.deal.id;

    const csvRes = await request(app).get('/api/analytics/export').set('Authorization', `Bearer ${acmeAdminToken}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain(`"'=HYPERLINK`);

    await request(app).delete(`/api/deals/${createdId}`).set('Authorization', `Bearer ${acmeAdminToken}`);
  });

  it('9. Refresh token reuse detection revokes all active sessions', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({ email: 'rep@apex.com', password: 'Password123!' });
    const cookieHeader = loginRes.headers['set-cookie'];
    const firstRefresh = await request(app).post('/api/auth/refresh').set('Cookie', cookieHeader);
    expect(firstRefresh.status).toBe(200);
    const replayRes = await request(app).post('/api/auth/refresh').set('Cookie', cookieHeader);
    expect(replayRes.status).toBe(401);
  });

  it('10. GET /api/search is strictly tenant-isolated', async () => {
    const acmeSearch = await request(app).get('/api/search?q=Veridian').set('Authorization', `Bearer ${acmeAdminToken}`);
    expect(acmeSearch.status).toBe(200);
    expect(acmeSearch.body.leads).toHaveLength(0);
    expect(acmeSearch.body.deals).toHaveLength(0);

    const apexSearch = await request(app).get('/api/search?q=Veridian').set('Authorization', `Bearer ${apexAdminToken}`);
    expect(apexSearch.status).toBe(200);
    expect(apexSearch.body.deals.length).toBeGreaterThan(0);
  });
});
