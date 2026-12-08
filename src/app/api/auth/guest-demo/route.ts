import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { setSessionCookie } from '@/lib/auth';
import { errorResponse, HttpError } from '@/lib/permissions';

export async function POST() {
  try {
    const demoUser = await prisma.user.findFirst({
      where: { isDemo: true, deletedAt: null },
      select: { id: true, name: true, email: true, username: true },
    });

    if (!demoUser) {
      throw new HttpError(404, 'Demo account is not seeded yet.', 'DEMO_UNAVAILABLE');
    }

    await setSessionCookie(demoUser.id);
    return NextResponse.json({ user: demoUser });
  } catch (err) {
    return errorResponse(err);
  }
}
