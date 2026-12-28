import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import Stripe from 'stripe';
import { Plan } from '@prisma/client';
import { stripe, isStripeConfigured } from '../config/stripe';
import { prisma } from '../config/prisma';
import { env } from '../config/env';

export async function createCheckoutSession(req: Request, res: Response, next: NextFunction) {
  try {
    const org = await prisma.organization.findUnique({ where: { id: req.organizationId! } });
    if (!org) return res.status(404).json({ error: 'Organization not found.' });

    if (!isStripeConfigured) {
      return res.json({
        mode: 'simulator',
        url: null,
        message: 'Running in free local billing simulator mode (no Stripe key required).',
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{ price: env.STRIPE_PRO_PRICE_ID, quantity: 1 }],
      success_url: `${env.CLIENT_URL}/billing?status=success`,
      cancel_url: `${env.CLIENT_URL}/billing?status=cancelled`,
      metadata: { organizationId: org.id },
    });

    return res.json({ mode: 'stripe', url: session.url });
  } catch (err: any) {
    if (err?.statusCode === 429) {
      return res.status(429).json({
        error: 'Payment provider rate limit reached. Please wait a few seconds and try again.',
      });
    }
    next(err);
  }
}

export async function simulateProUpgrade(req: Request, res: Response, next: NextFunction) {
  try {
    const simulatedEventId = `evt_sim_${crypto.randomBytes(8).toString('hex')}`;
    await prisma.$transaction(async (tx) => {
      await tx.webhookEvent.create({
        data: { id: simulatedEventId, type: 'checkout.session.completed (simulated)' },
      });
      await tx.organization.update({
        where: { id: req.organizationId! },
        data: {
          plan: Plan.PRO,
          stripeCustomerId: `cus_sim_${req.organizationId!.slice(0, 8)}`,
          stripeSubscriptionId: `sub_sim_${crypto.randomBytes(4).toString('hex')}`,
        },
      });
    });

    return res.json({ upgraded: true, plan: Plan.PRO, eventId: simulatedEventId });
  } catch (err) {
    next(err);
  }
}

export async function handleStripeWebhook(req: Request, res: Response) {
  const sig = req.headers['stripe-signature'] as string | undefined;
  if (!sig) return res.status(400).json({ error: 'Missing Stripe-Signature header.' });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid signature';
    return res.status(400).json({ error: `Webhook signature verification failed: ${message}` });
  }

  try {
    const alreadyProcessed = await prisma.webhookEvent.findUnique({ where: { id: event.id } });
    if (alreadyProcessed) return res.json({ received: true, duplicate: true });

    await prisma.$transaction(async (tx) => {
      await tx.webhookEvent.create({ data: { id: event.id, type: event.type } });
      if (event.type === 'checkout.session.completed') {
        const session = event.data.object as Stripe.Checkout.Session;
        const organizationId = session.metadata?.organizationId;
        if (organizationId) {
          await tx.organization.update({
            where: { id: organizationId },
            data: {
              plan: Plan.PRO,
              stripeCustomerId: typeof session.customer === 'string' ? session.customer : undefined,
              stripeSubscriptionId: typeof session.subscription === 'string' ? session.subscription : undefined,
            },
          });
        }
      }
    });

    return res.json({ received: true });
  } catch (err) {
    console.error('Stripe webhook processing failed:', err);
    return res.status(500).json({ error: 'Webhook processing failed. Retryable.' });
  }
}
