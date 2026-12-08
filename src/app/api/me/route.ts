import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { clearSessionCookie } from '@/lib/auth';
import { errorResponse, HttpError, requireUser } from '@/lib/permissions';
import { updateProfileSchema } from '@/lib/validation';

export async function GET() {
  try {
    const user = await requireUser();
    return NextResponse.json({ user });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, parsed.error.issues[0]?.message ?? 'Invalid profile update.', 'VALIDATION_ERROR');
    }

    const d = parsed.data;
    const cleanUsername = d.username ? d.username.replace(/^@/, '') : undefined;

    if (cleanUsername && cleanUsername !== user.username) {
      const taken = await prisma.user.findUnique({ where: { username: cleanUsername } });
      if (taken && taken.id !== user.id) {
        throw new HttpError(409, 'That username is already taken.', 'USERNAME_TAKEN');
      }
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(cleanUsername !== undefined ? { username: cleanUsername } : {}),
        ...(d.upiId !== undefined ? { upiId: d.upiId || null } : {}),
        ...(d.defaultCurrency !== undefined ? { defaultCurrency: d.defaultCurrency } : {}),
        ...(d.travelPref !== undefined ? { travelPref: d.travelPref } : {}),
        ...(d.motionEnabled !== undefined ? { motionEnabled: d.motionEnabled } : {}),
        ...(d.notifPrefs !== undefined ? { notifPrefs: JSON.stringify(d.notifPrefs) } : {}),
        ...(d.openTripsVis !== undefined ? { openTripsVis: d.openTripsVis } : {}),
        ...(d.friendReqPolicy !== undefined ? { friendReqPolicy: d.friendReqPolicy } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        upiId: true,
        avatarColor: true,
        defaultCurrency: true,
        travelPref: true,
        motionEnabled: true,
        notifPrefs: true,
        openTripsVis: true,
        friendReqPolicy: true,
        isDemo: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE() {
  try {
    const user = await requireUser();
    if (user.isDemo) {
      throw new HttpError(403, 'The guest demo account cannot be deleted.', 'DEMO_PROTECTED');
    }
    // Soft delete preserves past expenses and shares so group balances remain accurate
    await prisma.user.update({
      where: { id: user.id },
      data: { deletedAt: new Date() },
    });
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
