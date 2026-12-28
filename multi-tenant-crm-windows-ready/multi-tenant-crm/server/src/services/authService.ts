import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';
import { AuthPayload } from '../middleware/auth';

const SALT_ROUNDS = 10;

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function generateAccessToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

function generateRefreshToken(userId: string): string {
  return jwt.sign({ userId, jti: crypto.randomUUID() }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export async function registerOrganization(input: {
  organizationName: string;
  fullName: string;
  email: string;
  password: string;
}) {
  const existingUser = await prisma.user.findUnique({ where: { email: input.email } });
  if (existingUser) throw new AppError('Email is already registered.', 409);

  const baseSlug = input.organizationName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const slug = `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;
  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  const { org, user } = await prisma.$transaction(async (tx) => {
    const org = await tx.organization.create({ data: { name: input.organizationName, slug } });
    const user = await tx.user.create({
      data: {
        organizationId: org.id,
        email: input.email,
        passwordHash,
        fullName: input.fullName,
        role: Role.SUPER_ADMIN,
      },
    });
    return { org, user };
  });

  const tokens = await issueTokens(user);
  return {
    ...tokens,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      organizationId: org.id,
      organizationName: org.name,
      plan: org.plan,
    },
  };
}

export async function loginUser(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: { organization: true },
  });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError('Invalid email or password.', 401);
  }

  const tokens = await issueTokens(user);
  return {
    ...tokens,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      organizationId: user.organizationId,
      organizationName: user.organization.name,
      plan: user.organization.plan,
    },
  };
}

async function issueTokens(user: { id: string; organizationId: string; role: Role; email: string }) {
  const accessToken = generateAccessToken({
    userId: user.id,
    organizationId: user.organizationId,
    role: user.role,
    email: user.email,
  });

  const refreshToken = generateRefreshToken(user.id);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await prisma.refreshToken.create({
    data: { userId: user.id, tokenHash: hashToken(refreshToken), expiresAt },
  });

  return { accessToken, refreshToken };
}

export async function rotateRefreshToken(rawToken: string) {
  const tokenHash = hashToken(rawToken);
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: { include: { organization: true } } },
  });

  if (!stored || stored.expiresAt < new Date()) {
    throw new AppError('Refresh token is invalid or expired.', 401);
  }

  if (stored.revoked) {
    await prisma.refreshToken.updateMany({
      where: { userId: stored.userId },
      data: { revoked: true },
    });
    throw new AppError('Refresh token reuse detected. All sessions revoked.', 401);
  }

  await prisma.refreshToken.update({ where: { id: stored.id }, data: { revoked: true } });

  const tokens = await issueTokens(stored.user);
  return {
    ...tokens,
    user: {
      id: stored.user.id,
      email: stored.user.email,
      fullName: stored.user.fullName,
      role: stored.user.role,
      organizationId: stored.user.organizationId,
      organizationName: stored.user.organization.name,
      plan: stored.user.organization.plan,
    },
  };
}

export async function revokeRefreshToken(rawToken: string) {
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(rawToken) },
    data: { revoked: true },
  });
}
