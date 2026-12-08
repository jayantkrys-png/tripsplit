import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, setSessionCookie } from '@/lib/auth';
import { signupSchema } from '@/lib/validation';
import { errorResponse, HttpError } from '@/lib/permissions';
import { assertRateLimit, getClientKey } from '@/lib/rate-limit';

const AVATAR_COLORS = ['#7B3A1D', '#C28A5C', '#8E9A78', '#A0714D', '#6F7F5E'];

export async function POST(req: Request) {
  try {
    assertRateLimit(`signup:${getClientKey(req)}`, 10, 60_000);
    const body = await req.json().catch(() => null);
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, parsed.error.issues[0]?.message ?? 'Invalid input.', 'VALIDATION_ERROR');
    }

    const { name, email, password } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new HttpError(409, 'An account with this email already exists.', 'EMAIL_EXISTS');
    }

    const baseHandle = email.split('@')[0].replace(/[^a-z0-9.]/gi, '').toLowerCase() || 'traveller';
    const suffix = Math.random().toString(36).slice(2, 6);
    const username = `${baseHandle}.${suffix}`;
    const avatarColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: hashPassword(password),
        username,
        avatarColor,
      },
      select: { id: true, name: true, email: true, username: true },
    });

    await setSessionCookie(user.id);
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
