import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { setSessionCookie, verifyPassword } from '@/lib/auth';
import { loginSchema } from '@/lib/validation';
import { errorResponse, HttpError } from '@/lib/permissions';
import { assertRateLimit, getClientKey } from '@/lib/rate-limit';

export async function POST(req: Request) {
  try {
    assertRateLimit(`login:${getClientKey(req)}`, 15, 60_000);
    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(
        400,
        'Enter a valid email and a password of at least 8 characters.',
        'VALIDATION_ERROR'
      );
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findFirst({
      where: { email, deletedAt: null },
      select: { id: true, name: true, email: true, username: true, passwordHash: true },
    });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      throw new HttpError(401, 'Email or password is incorrect.', 'INVALID_CREDENTIALS');
    }

    await setSessionCookie(user.id);
    return NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, username: user.username },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
