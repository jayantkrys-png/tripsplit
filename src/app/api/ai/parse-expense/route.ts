import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { parseNaturalExpense } from '@/lib/adapters/ai';
import { errorResponse, HttpError, requireTripMember, requireUser } from '@/lib/permissions';
import { assertRateLimit } from '@/lib/rate-limit';

const parseSchema = z.object({
  tripId: z.string().min(1),
  text: z.string().trim().min(3, 'Describe the expense first.').max(240),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    assertRateLimit(`ai:${user.id}`, 20, 60_000);
    const body = await req.json().catch(() => null);
    const parsed = parseSchema.safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, parsed.error.issues[0]?.message ?? 'Invalid prompt.', 'VALIDATION_ERROR');
    }

    await requireTripMember(parsed.data.tripId, user.id);

    const members = await prisma.tripMember.findMany({
      where: { tripId: parsed.data.tripId },
      include: { user: { select: { name: true } } },
    });
    const firstNames = members.map((m) => m.user.name.split(' ')[0]);

    const result = await parseNaturalExpense(parsed.data.text, firstNames);
    return NextResponse.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
