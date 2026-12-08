import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { errorResponse, HttpError, requireUser } from '@/lib/permissions';

const sendFriendSchema = z.object({
  query: z.string().trim().min(2, 'Enter an email or @username.').max(120),
});

const respondFriendSchema = z.object({
  friendshipId: z.string().min(1),
  action: z.enum(['accept', 'decline', 'cancel']),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = sendFriendSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, parsed.error.issues[0]?.message ?? 'Invalid query.', 'VALIDATION_ERROR');
    }

    const q = parsed.data.query.replace(/^@/, '').toLowerCase();
    const target = await prisma.user.findFirst({
      where: {
        deletedAt: null,
        OR: [{ email: q }, { username: q }],
      },
      select: { id: true, name: true, friendReqPolicy: true },
    });

    if (!target) {
      throw new HttpError(404, 'No TripSplit user matched that email or username.', 'USER_NOT_FOUND');
    }
    if (target.id === user.id) {
      throw new HttpError(400, 'You cannot send a friend request to yourself.', 'SELF_REQUEST');
    }
    if (target.friendReqPolicy === 'Nobody') {
      throw new HttpError(403, 'This user is not accepting friend requests right now.', 'REQUESTS_DISABLED');
    }

    const [userAId, userBId] = [user.id, target.id].sort();
    const existing = await prisma.friendship.findUnique({
      where: { userAId_userBId: { userAId, userBId } },
    });
    if (existing) {
      throw new HttpError(409, 'A friend connection or request already exists.', 'ALREADY_EXISTS');
    }

    const created = await prisma.$transaction(async (tx) => {
      const f = await tx.friendship.create({
        data: {
          userAId,
          userBId,
          status: 'pending',
          requestedById: user.id,
        },
      });
      await tx.notification.create({
        data: {
          userId: target.id,
          type: 'friend',
          tripName: 'Community',
          text: `${user.name} sent you a friend request.`,
          ctaLabel: 'Review',
          ctaHref: '/community?tab=Requests',
        },
      });
      return f;
    });

    return NextResponse.json({ friendship: created, targetName: target.name }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = respondFriendSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, 'Invalid action.', 'VALIDATION_ERROR');
    }

    const f = await prisma.friendship.findUnique({ where: { id: parsed.data.friendshipId } });
    if (!f || (f.userAId !== user.id && f.userBId !== user.id)) {
      throw new HttpError(404, 'Friend request not found.', 'NOT_FOUND');
    }

    if (parsed.data.action === 'cancel') {
      if (f.requestedById !== user.id || f.status !== 'pending') {
        throw new HttpError(403, 'Only pending outgoing requests can be cancelled.', 'FORBIDDEN');
      }
      await prisma.friendship.delete({ where: { id: f.id } });
      return NextResponse.json({ ok: true });
    }

    if (f.requestedById === user.id) {
      throw new HttpError(403, 'You cannot respond to your own request.', 'FORBIDDEN');
    }

    if (parsed.data.action === 'accept') {
      await prisma.friendship.update({
        where: { id: f.id },
        data: { status: 'accepted' },
      });
    } else {
      await prisma.friendship.delete({ where: { id: f.id } });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
