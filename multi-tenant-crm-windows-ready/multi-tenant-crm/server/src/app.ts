import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { swaggerSpec } from './config/swagger';
import { errorHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import { handleStripeWebhook } from './controllers/billingController';

import healthRoutes from './routes/health';
import authRoutes from './routes/auth';
import teamRoutes from './routes/team';
import leadsRoutes from './routes/leads';
import dealsRoutes from './routes/deals';
import analyticsRoutes from './routes/analytics';
import billingRoutes from './routes/billing';
import searchRoutes from './routes/search';
import companiesRoutes from './routes/companies';
import contactsRoutes from './routes/contacts';
import tasksRoutes from './routes/tasks';
import activitiesRoutes from './routes/activities';
import auditLogsRoutes from './routes/auditLogs';
import apiKeysRoutes from './routes/apiKeys';
import webhooksRoutes from './routes/webhooks';

export const app = express();
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(requestLogger);

app.post('/api/billing/webhook', express.raw({ type: 'application/json' }), handleStripeWebhook);

app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/team', teamRoutes);
app.use('/api/leads', leadsRoutes);
app.use('/api/deals', dealsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/companies', companiesRoutes);
app.use('/api/contacts', contactsRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/activities', activitiesRoutes);
app.use('/api/audit-logs', auditLogsRoutes);
app.use('/api/api-keys', apiKeysRoutes);
app.use('/api/webhooks', webhooksRoutes);

app.use(errorHandler);
