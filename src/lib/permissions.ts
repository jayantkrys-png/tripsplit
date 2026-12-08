import { NextResponse } from 'next/server';
import { prisma } from './prisma';
import { getSessionUser, type SessionUser } from './auth';

export class HttpError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, message: string, code = 'ERROR', details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function errorResponse(err: unknown) {
  if (err instanceof HttpError) {
    return NextResponse.json(
      { error: err.message, code: err.code, details: err.details },
      { status: err.status }
    );
  }
  console.error('[TripSplit API Error]', err);
  return NextResponse.json(
    { error: 'Something went wrong on our side.', code: 'INTERNAL_ERROR' },
    { status: 500 }
  );
}

/**
 * Require an authenticated user session; throws 401 if unauthenticated.
 */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new HttpError(401, 'Please sign in to continue.', 'UNAUTHORIZED');
  }
  return user;
}

/**
 * Require that the authenticated user is a member of the trip.
 * Throws 404 if trip does not exist, 403 if not a member.
 */
export async function requireTripMember(tripId: string, userId: string) {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: {
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              username: true,
              upiId: true,
              avatarColor: true,
            },
          },
        },
        orderBy: [{ joinedAt: 'asc' }, { userId: 'asc' }],
      },
    },
  });

  if (!trip) {
    throw new HttpError(404, 'Trip not found.', 'NOT_FOUND');
  }

  const membership = trip.members.find((m) => m.userId === userId);
  if (!membership) {
    throw new HttpError(403, 'You do not have access to this trip.', 'FORBIDDEN');
  }

  return { trip, membership };
}

/**
 * Require that the authenticated user is a trip admin.
 */
export async function requireTripAdmin(tripId: string, userId: string) {
  const { trip, membership } = await requireTripMember(tripId, userId);
  if (membership.role !== 'admin') {
    throw new HttpError(403, 'Only the trip admin can do that.', 'FORBIDDEN');
  }
  return { trip, membership };
}

/**
 * Guard against mutations on a closed trip.
 */
export function assertTripEditable(tripStatus: string) {
  if (tripStatus === 'closed') {
    throw new HttpError(403, 'This trip is closed and read-only.', 'TRIP_CLOSED');
  }
}
