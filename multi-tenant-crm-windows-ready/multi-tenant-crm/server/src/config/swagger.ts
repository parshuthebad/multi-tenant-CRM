import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Multi-Tenant SaaS CRM API',
      version: '1.0.0',
      description: 'B2B Multi-Tenant CRM with strict JWT tenant isolation, RBAC, Redis analytics, and Stripe billing.',
    },
    servers: [{ url: 'http://localhost:5000/api', description: 'Local Development' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
