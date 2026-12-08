import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { fetchDestinationPhoto } from '@/lib/adapters/images';
import { computeBalances, formatDateRange, normalizeCurrency } from '@/lib/domain';
import { errorResponse, HttpError, requireUser } from '@/lib/permissions';
import { createTripSchema } from '@/lib/validation';
import { estimateDistanceKm } from '@/lib/domain/itinerary';

function generateJoinCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function makeSlug(name: string, code: string): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 18) || 'trip';
  return `${base}-${code.slice(0, 3).toLowerCase()}`;
}

export async function GET() {
  try {
    const user = await requireUser();
    const memberships = await prisma.tripMember.findMany({
      where: { userId: user.id },
      include: {
        trip: {
          include: {
            members: {
              select: { userId: true },
            },
            stops: {
              where: { deletedAt: null },
              orderBy: { position: 'asc' },
              select: { name: true },
            },
            expenses: {
              where: { deletedAt: null },
              include: { shares: true },
            },
          },
        },
      },
      orderBy: { trip: { startDate: 'asc' } },
    });

    const trips = memberships.map((m) => {
      const t = m.trip;
      const balances = computeBalances(
        t.expenses.map((e) => ({
          id: e.id,
          amountMinor: e.amountMinor,
          category: e.category,
          date: e.date,
          payerId: e.payerId,
          deletedAt: e.deletedAt,
          shares: e.shares.map((s) => ({ userId: s.userId, amountMinor: s.amountMinor })),
        })),
        t.members.map((x) => x.userId)
      );
      const myBal = balances.find((b) => b.userId === user.id);
      const dayCount =
        t.startDate && t.endDate
          ? Math.max(1, Math.round((t.endDate.getTime() - t.startDate.getTime()) / 86400000) + 1)
          : 1;

      return {
        id: t.id,
        name: t.name,
        originName: t.originName,
        destinationName: t.destinationName,
        route: t.stops.map((s) => s.name).join(' → ') || `${t.originName} → ${t.destinationName}`,
        startDate: t.startDate ? t.startDate.toISOString() : null,
        endDate: t.endDate ? t.endDate.toISOString() : null,
        dateRangeLabel: formatDateRange(t.startDate, t.endDate),
        dayCount,
        currency: normalizeCurrency(t.currency),
        status: t.status,
        role: m.role === 'admin' ? 'Admin' : 'Member',
        isCreator: t.createdById === user.id,
        memberCount: t.members.length,
        expenseCount: t.expenses.length,
        myNetMinor: myBal?.netMinor ?? 0,
        coverImage: t.coverImage,
      };
    });

    return NextResponse.json({ trips });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = createTripSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, parsed.error.issues[0]?.message ?? 'Invalid trip input.', 'VALIDATION_ERROR');
    }

    const d = parsed.data;
    const joinCode = generateJoinCode();
    const inviteSlug = makeSlug(d.name, joinCode);
    const startDate = d.startDate ? new Date(`${d.startDate}T00:00:00Z`) : null;
    const endDate = d.endDate ? new Date(`${d.endDate}T00:00:00Z`) : null;

    const allStops = [d.originName, ...d.stops, d.destinationName];
    const firstName = user.name.split(' ')[0];
    const coverImage = await fetchDestinationPhoto(d.destinationName || d.name);
    const stopImages = await Promise.all(allStops.map((s) => fetchDestinationPhoto(s)));

    const created = await prisma.$transaction(async (tx) => {
      const trip = await tx.trip.create({
        data: {
          name: d.name,
          originName: d.originName,
          destinationName: d.destinationName,
          startDate,
          endDate,
          currency: d.currency,
          status: d.status,
          createdById: user.id,
          joinCode,
          inviteSlug,
          travelPref: d.travelPref,
          coverImage,
        },
      });

      await tx.tripMember.create({
        data: {
          tripId: trip.id,
          userId: user.id,
          role: 'admin',
          joinedAt: new Date(),
        },
      });

      const createdStops = [];
      for (let i = 0; i < allStops.length; i++) {
        const stopName = allStops[i];
        const stop = await tx.stop.create({
          data: {
            tripId: trip.id,
            position: i,
            name: stopName,
            stayLabel: i === 0 ? 'Start' : i === allStops.length - 1 ? 'End' : 'Stop',
            imageUrl: stopImages[i],
          },
        });
        createdStops.push(stop);
      }

      for (let i = 0; i < createdStops.length - 1; i++) {
        await tx.leg.create({
          data: {
            tripId: trip.id,
            fromStopId: createdStops[i].id,
            toStopId: createdStops[i + 1].id,
            mode: null,
            distanceKm: estimateDistanceKm(createdStops[i].name, createdStops[i + 1].name),
          },
        });
      }

      await tx.auditLog.create({
        data: {
          tripId: trip.id,
          actorId: user.id,
          action: 'trip_created',
          entityType: 'trip',
          entityId: trip.id,
          summary: `${firstName} created the trip`,
        },
      });

      return trip;
    });

    return NextResponse.json({ trip: created }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
