import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/lib/auth';
import { CURATED_PHOTOS } from '../src/lib/adapters/images';

const prisma = new PrismaClient();

async function main() {
  // Clean existing rows in dependency order so seed is idempotent
  await prisma.notification.deleteMany();
  await prisma.friendship.deleteMany();
  await prisma.joinRequest.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.transfer.deleteMany();
  await prisma.expenseShare.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.leg.deleteMany();
  await prisma.stop.deleteMany();
  await prisma.tripMember.deleteMany();
  await prisma.trip.deleteMany();
  await prisma.user.deleteMany();

  const demoPasswordHash = hashPassword('tripsplit123');

  // Seed core users (PRD worked example + community friends)
  const aman = await prisma.user.create({
    data: {
      id: 'user_aman',
      name: 'Aman Verma',
      email: 'aman@example.com',
      passwordHash: demoPasswordHash,
      username: 'aman.verma',
      upiId: 'aman@okbank',
      avatarColor: '#7B3A1D',
    },
  });

  const riya = await prisma.user.create({
    data: {
      id: 'user_riya',
      name: 'Riya Sharma',
      email: 'riya@example.com',
      passwordHash: demoPasswordHash,
      username: 'riya.travels',
      upiId: 'riya@okbank',
      avatarColor: '#C28A5C',
      isDemo: true,
    },
  });

  const karan = await prisma.user.create({
    data: {
      id: 'user_karan',
      name: 'Karan Mehta',
      email: 'karan@example.com',
      passwordHash: demoPasswordHash,
      username: 'karan.m',
      upiId: 'karan@okbank',
      avatarColor: '#8E9A78',
    },
  });

  const neha = await prisma.user.create({
    data: {
      id: 'user_neha',
      name: 'Neha Kapoor',
      email: 'neha@example.com',
      passwordHash: demoPasswordHash,
      username: 'neha.k',
      upiId: 'neha@okbank',
      avatarColor: '#A0714D',
    },
  });

  const meera = await prisma.user.create({
    data: {
      id: 'user_meera',
      name: 'Meera Joshi',
      email: 'meera@example.com',
      passwordHash: demoPasswordHash,
      username: 'meera.j',
      avatarColor: '#6F7F5E',
    },
  });

  const ishaan = await prisma.user.create({
    data: {
      id: 'user_ishaan',
      name: 'Ishaan Rao',
      email: 'ishaan@example.com',
      passwordHash: demoPasswordHash,
      username: 'ishaan.rao',
      avatarColor: '#9A8B7E',
    },
  });

  const tara = await prisma.user.create({
    data: {
      id: 'user_tara',
      name: 'Tara Nair',
      email: 'tara@example.com',
      passwordHash: demoPasswordHash,
      username: 'tara.nair',
      avatarColor: '#C28A5C',
    },
  });

  const dev = await prisma.user.create({
    data: {
      id: 'user_dev',
      name: 'Dev Malhotra',
      email: 'dev@example.com',
      passwordHash: demoPasswordHash,
      username: 'dev.m',
      avatarColor: '#7B3A1D',
    },
  });

  // 1. Primary seeded trip: "Rajasthan, Slowly" (PRD Worked Example)
  const rajasthan = await prisma.trip.create({
    data: {
      id: 'trip_rajasthan',
      name: 'Rajasthan, Slowly',
      originName: 'Delhi',
      destinationName: 'Udaipur',
      startDate: new Date('2027-02-14T00:00:00Z'),
      endDate: new Date('2027-02-19T00:00:00Z'),
      currency: 'INR',
      status: 'upcoming',
      createdById: aman.id,
      membersCanInvite: true,
      requireApproval: true,
      isOpen: false,
      joinCode: 'RJ7K2Q',
      inviteSlug: 'rajasthan-slowly-k2q',
      travelPref: 'Balanced',
      coverImage: CURATED_PHOTOS.rajasthan,
    },
  });

  await prisma.tripMember.createMany({
    data: [
      { tripId: rajasthan.id, userId: aman.id, role: 'admin', joinedAt: new Date('2027-01-02T10:02:00Z') },
      { tripId: rajasthan.id, userId: riya.id, role: 'member', joinedAt: new Date('2027-01-02T18:40:00Z') },
      { tripId: rajasthan.id, userId: karan.id, role: 'member', joinedAt: new Date('2027-01-03T09:15:00Z') },
      { tripId: rajasthan.id, userId: neha.id, role: 'member', joinedAt: new Date('2027-02-17T08:30:00Z') },
    ],
  });

  const stopDelhi = await prisma.stop.create({
    data: {
      id: 'stop_delhi',
      tripId: rajasthan.id,
      position: 0,
      name: 'Delhi',
      departAt: 'Depart Sun 14 Feb · 06:00',
      stayLabel: 'Start',
      notes: 'Meet at New Delhi station, Gate 1.',
      imageUrl: CURATED_PHOTOS.delhi,
    },
  });
  const stopJaipur = await prisma.stop.create({
    data: {
      id: 'stop_jaipur',
      tripId: rajasthan.id,
      position: 1,
      name: 'Jaipur',
      arriveAt: 'Sun 14 Feb 10:30',
      departAt: 'Tue 16 Feb 09:00',
      stayLabel: '2 nights',
      notes: 'Hotel near MI Road, prepaid by Aman.',
      imageUrl: CURATED_PHOTOS.jaipur,
    },
  });
  const stopPushkar = await prisma.stop.create({
    data: {
      id: 'stop_pushkar',
      tripId: rajasthan.id,
      position: 2,
      name: 'Pushkar',
      arriveAt: 'Tue 16 Feb 13:00',
      departAt: 'Thu 18 Feb 08:00',
      stayLabel: '2 nights',
      notes: 'Scooters for the lake loop.',
      imageUrl: CURATED_PHOTOS.pushkar,
    },
  });
  const stopUdaipur = await prisma.stop.create({
    data: {
      id: 'stop_udaipur',
      tripId: rajasthan.id,
      position: 3,
      name: 'Udaipur',
      arriveAt: 'Thu 18 Feb 15:30',
      departAt: 'Fri 19 Feb',
      stayLabel: '1 night · end',
      notes: '',
      imageUrl: CURATED_PHOTOS.udaipur,
    },
  });

  await prisma.activity.createMany({
    data: [
      { stopId: stopDelhi.id, label: 'Chai at the station' },
      { stopId: stopJaipur.id, label: 'Amber Fort' },
      { stopId: stopJaipur.id, label: 'Hawa Mahal at sunrise' },
      { stopId: stopPushkar.id, label: 'Savitri Temple hike' },
      { stopId: stopUdaipur.id, label: 'Boat on Lake Pichola' },
    ],
  });

  await prisma.leg.createMany({
    data: [
      { tripId: rajasthan.id, fromStopId: stopDelhi.id, toStopId: stopJaipur.id, mode: 'train', distanceKm: 280 },
      { tripId: rajasthan.id, fromStopId: stopJaipur.id, toStopId: stopPushkar.id, mode: 'cab', distanceKm: 145 },
      { tripId: rajasthan.id, fromStopId: stopPushkar.id, toStopId: stopUdaipur.id, mode: 'bus', distanceKm: 280 },
    ],
  });

  // 3 worked-example expenses (total ₹12,600)
  const expHotel = await prisma.expense.create({
    data: {
      id: 'exp_jaipur_hotel',
      tripId: rajasthan.id,
      title: 'Jaipur hotel, 2 nights',
      amountMinor: 900000,
      category: 'Stay',
      date: new Date('2027-02-14T12:00:00Z'),
      payerId: aman.id,
      splitType: 'equal',
      isFixed: true,
      createdById: aman.id,
    },
  });
  await prisma.expenseShare.createMany({
    data: [
      { expenseId: expHotel.id, userId: aman.id, amountMinor: 300000 },
      { expenseId: expHotel.id, userId: riya.id, amountMinor: 300000 },
      { expenseId: expHotel.id, userId: karan.id, amountMinor: 300000 },
    ],
  });

  const expDinner = await prisma.expense.create({
    data: {
      id: 'exp_day2_dinner',
      tripId: rajasthan.id,
      title: 'Day 2 dinner',
      amountMinor: 240000,
      category: 'Food',
      date: new Date('2027-02-15T20:00:00Z'),
      payerId: riya.id,
      splitType: 'equal',
      isFixed: false,
      createdById: riya.id,
    },
  });
  await prisma.expenseShare.createMany({
    data: [
      { expenseId: expDinner.id, userId: aman.id, amountMinor: 80000 },
      { expenseId: expDinner.id, userId: riya.id, amountMinor: 80000 },
      { expenseId: expDinner.id, userId: karan.id, amountMinor: 80000 },
    ],
  });

  const expScooter = await prisma.expense.create({
    data: {
      id: 'exp_pushkar_scooter',
      tripId: rajasthan.id,
      title: 'Scooter rental, Pushkar',
      amountMinor: 120000,
      category: 'Transport',
      date: new Date('2027-02-17T14:00:00Z'),
      payerId: karan.id,
      splitType: 'equal',
      isFixed: false,
      createdById: karan.id,
    },
  });
  await prisma.expenseShare.createMany({
    data: [
      { expenseId: expScooter.id, userId: aman.id, amountMinor: 30000 },
      { expenseId: expScooter.id, userId: riya.id, amountMinor: 30000 },
      { expenseId: expScooter.id, userId: karan.id, amountMinor: 30000 },
      { expenseId: expScooter.id, userId: neha.id, amountMinor: 30000 },
    ],
  });

  await prisma.joinRequest.create({
    data: {
      tripId: rajasthan.id,
      userId: ishaan.id,
      note: 'Friend of Karan · via open trip',
      status: 'pending',
    },
  });

  await prisma.auditLog.createMany({
    data: [
      {
        tripId: rajasthan.id,
        actorId: aman.id,
        action: 'trip_created',
        entityType: 'trip',
        entityId: rajasthan.id,
        summary: 'Aman created the trip',
        createdAt: new Date('2027-01-02T10:02:00Z'),
      },
      {
        tripId: rajasthan.id,
        actorId: aman.id,
        action: 'leg_mode_set',
        entityType: 'leg',
        entityId: 'leg_pushkar_udaipur',
        summary: 'Aman set Pushkar → Udaipur to Bus',
        createdAt: new Date('2027-01-03T11:20:00Z'),
      },
      {
        tripId: rajasthan.id,
        actorId: aman.id,
        action: 'expense_added',
        entityType: 'expense',
        entityId: expHotel.id,
        summary: 'Aman added fixed cost Jaipur hotel · ₹9,000',
        createdAt: new Date('2027-01-04T15:10:00Z'),
      },
      {
        tripId: rajasthan.id,
        actorId: riya.id,
        action: 'expense_added',
        entityType: 'expense',
        entityId: expDinner.id,
        summary: 'Riya added Day 2 dinner · ₹2,400',
        createdAt: new Date('2027-02-15T20:15:00Z'),
      },
      {
        tripId: rajasthan.id,
        actorId: neha.id,
        action: 'member_joined',
        entityType: 'member',
        entityId: neha.id,
        summary: 'Neha joined via invite link',
        createdAt: new Date('2027-02-17T08:30:00Z'),
      },
      {
        tripId: rajasthan.id,
        actorId: karan.id,
        action: 'expense_added',
        entityType: 'expense',
        entityId: expScooter.id,
        summary: 'Karan added Scooter rental, Pushkar · ₹1,200',
        createdAt: new Date('2027-02-17T14:20:00Z'),
      },
    ],
  });

  // 2. Second trip: "Kerala Backwaters" (Planning, Riya is Admin)
  const kerala = await prisma.trip.create({
    data: {
      id: 'trip_kerala',
      name: 'Kerala Backwaters',
      originName: 'Kochi',
      destinationName: 'Alleppey',
      startDate: new Date('2027-03-12T00:00:00Z'),
      endDate: new Date('2027-03-17T00:00:00Z'),
      currency: 'INR',
      status: 'planning',
      createdById: riya.id,
      isOpen: true,
      requireApproval: true,
      joinCode: 'KL4B9M',
      inviteSlug: 'kerala-backwaters-b9m',
      coverImage: CURATED_PHOTOS.kerala,
    },
  });

  await prisma.tripMember.createMany({
    data: [
      { tripId: kerala.id, userId: riya.id, role: 'admin', joinedAt: new Date('2027-01-10T09:00:00Z') },
      { tripId: kerala.id, userId: aman.id, role: 'member', joinedAt: new Date('2027-01-11T10:00:00Z') },
      { tripId: kerala.id, userId: karan.id, role: 'member', joinedAt: new Date('2027-01-12T10:00:00Z') },
    ],
  });

  const kStop1 = await prisma.stop.create({
    data: { id: 'stop_kochi', tripId: kerala.id, position: 0, name: 'Kochi', stayLabel: '2 nights', imageUrl: CURATED_PHOTOS.kochi },
  });
  const kStop2 = await prisma.stop.create({
    data: { id: 'stop_alleppey', tripId: kerala.id, position: 1, name: 'Alleppey', stayLabel: '3 nights', imageUrl: CURATED_PHOTOS.alleppey },
  });
  await prisma.leg.create({
    data: { tripId: kerala.id, fromStopId: kStop1.id, toStopId: kStop2.id, mode: 'cab', distanceKm: 55 },
  });
  const expHouseboat = await prisma.expense.create({
    data: {
      id: 'exp_houseboat',
      tripId: kerala.id,
      title: 'Houseboat deposit',
      amountMinor: 900000,
      category: 'Stay',
      date: new Date('2027-03-12T10:00:00Z'),
      payerId: riya.id,
      splitType: 'equal',
      isFixed: true,
      createdById: riya.id,
    },
  });
  await prisma.expenseShare.createMany({
    data: [
      { expenseId: expHouseboat.id, userId: riya.id, amountMinor: 300000 },
      { expenseId: expHouseboat.id, userId: aman.id, amountMinor: 300000 },
      { expenseId: expHouseboat.id, userId: karan.id, amountMinor: 300000 },
    ],
  });

  // 3. Draft trip: "Himachal Long Weekend"
  const himachal = await prisma.trip.create({
    data: {
      id: 'trip_himachal',
      name: 'Himachal Long Weekend',
      originName: 'Manali',
      destinationName: 'Kaza',
      currency: 'INR',
      status: 'draft',
      createdById: riya.id,
      joinCode: 'HP2X8N',
      inviteSlug: 'himachal-weekend-x8n',
      coverImage: CURATED_PHOTOS.manali,
    },
  });
  await prisma.tripMember.create({
    data: { tripId: himachal.id, userId: riya.id, role: 'admin', joinedAt: new Date('2027-01-15T12:00:00Z') },
  });
  await prisma.stop.createMany({
    data: [
      { tripId: himachal.id, position: 0, name: 'Manali', stayLabel: 'Start', imageUrl: CURATED_PHOTOS.manali },
      { tripId: himachal.id, position: 1, name: 'Kaza', stayLabel: 'End', imageUrl: CURATED_PHOTOS.manali },
    ],
  });

  // 4. Closed trip: "Goa with the College Gang"
  const goa = await prisma.trip.create({
    data: {
      id: 'trip_goa',
      name: 'Goa with the College Gang',
      originName: 'North Goa',
      destinationName: 'South Goa',
      startDate: new Date('2026-10-03T00:00:00Z'),
      endDate: new Date('2026-10-07T00:00:00Z'),
      currency: 'INR',
      status: 'closed',
      closedAt: new Date('2026-10-07T21:15:00Z'),
      createdById: aman.id,
      joinCode: 'GA9P4C',
      inviteSlug: 'goa-college-p4c',
      coverImage: CURATED_PHOTOS.goa,
    },
  });
  await prisma.tripMember.createMany({
    data: [
      { tripId: goa.id, userId: aman.id, role: 'admin', joinedAt: new Date('2026-09-10T09:00:00Z') },
      { tripId: goa.id, userId: riya.id, role: 'member', joinedAt: new Date('2026-09-10T12:00:00Z') },
      { tripId: goa.id, userId: karan.id, role: 'member', joinedAt: new Date('2026-09-10T15:00:00Z') },
    ],
  });
  const gStop1 = await prisma.stop.create({
    data: { id: 'stop_north_goa', tripId: goa.id, position: 0, name: 'North Goa', stayLabel: '3 nights', imageUrl: CURATED_PHOTOS.goa },
  });
  const gStop2 = await prisma.stop.create({
    data: { id: 'stop_south_goa', tripId: goa.id, position: 1, name: 'South Goa', stayLabel: '2 nights', imageUrl: CURATED_PHOTOS.goa },
  });
  await prisma.leg.create({
    data: { tripId: goa.id, fromStopId: gStop1.id, toStopId: gStop2.id, mode: 'cab', distanceKm: 65 },
  });
  const expGoaVilla = await prisma.expense.create({
    data: {
      id: 'exp_goa_villa',
      tripId: goa.id,
      title: 'Beach villa, Anjuna',
      amountMinor: 1200000,
      category: 'Stay',
      date: new Date('2026-10-03T14:00:00Z'),
      payerId: karan.id,
      splitType: 'equal',
      isFixed: true,
      createdById: karan.id,
    },
  });
  await prisma.expenseShare.createMany({
    data: [
      { expenseId: expGoaVilla.id, userId: aman.id, amountMinor: 400000 },
      { expenseId: expGoaVilla.id, userId: riya.id, amountMinor: 400000 },
      { expenseId: expGoaVilla.id, userId: karan.id, amountMinor: 400000 },
    ],
  });
  await prisma.transfer.createMany({
    data: [
      { tripId: goa.id, fromUserId: aman.id, toUserId: karan.id, amountMinor: 400000, paidAt: new Date('2026-10-08T10:00:00Z') },
      { tripId: goa.id, fromUserId: riya.id, toUserId: karan.id, amountMinor: 400000, paidAt: new Date('2026-10-08T10:30:00Z') },
    ],
  });

  // 5. Open trips from friends (for Community & Dashboard)
  const manaliOpen = await prisma.trip.create({
    data: {
      id: 'trip_manali_spiti',
      name: 'Manali & Spiti',
      originName: 'Manali',
      destinationName: 'Kaza',
      startDate: new Date('2027-06-06T00:00:00Z'),
      endDate: new Date('2027-06-14T00:00:00Z'),
      currency: 'INR',
      status: 'planning',
      createdById: meera.id,
      isOpen: true,
      requireApproval: true,
      joinCode: 'MS6L4W',
      inviteSlug: 'manali-spiti-l4w',
      coverImage: CURATED_PHOTOS.manali,
    },
  });
  await prisma.tripMember.createMany({
    data: [
      { tripId: manaliOpen.id, userId: meera.id, role: 'admin', joinedAt: new Date('2027-01-20T09:00:00Z') },
      { tripId: manaliOpen.id, userId: aman.id, role: 'member', joinedAt: new Date('2027-01-22T09:00:00Z') },
    ],
  });
  await prisma.stop.createMany({
    data: [
      { tripId: manaliOpen.id, position: 0, name: 'Manali', stayLabel: 'Start', imageUrl: CURATED_PHOTOS.manali },
      { tripId: manaliOpen.id, position: 1, name: 'Kaza', stayLabel: 'End', imageUrl: CURATED_PHOTOS.manali },
    ],
  });

  const kashmirOpen = await prisma.trip.create({
    data: {
      id: 'trip_kashmir_open',
      name: 'Kashmir, Slowly',
      originName: 'Srinagar',
      destinationName: 'Pahalgam',
      startDate: new Date('2027-04-18T00:00:00Z'),
      endDate: new Date('2027-04-25T00:00:00Z'),
      currency: 'INR',
      status: 'planning',
      createdById: ishaan.id,
      isOpen: true,
      requireApproval: false,
      joinCode: 'KS8R3V',
      inviteSlug: 'kashmir-slowly-r3v',
      coverImage: CURATED_PHOTOS.kashmir,
    },
  });
  await prisma.tripMember.create({
    data: { tripId: kashmirOpen.id, userId: ishaan.id, role: 'admin', joinedAt: new Date('2027-01-21T09:00:00Z') },
  });
  await prisma.stop.createMany({
    data: [
      { tripId: kashmirOpen.id, position: 0, name: 'Srinagar', stayLabel: 'Start', imageUrl: CURATED_PHOTOS.kashmir },
      { tripId: kashmirOpen.id, position: 1, name: 'Pahalgam', stayLabel: 'End', imageUrl: CURATED_PHOTOS.kashmir },
    ],
  });

  // Friendships for Riya & Aman
  await prisma.friendship.createMany({
    data: [
      { userAId: aman.id, userBId: riya.id, status: 'accepted', requestedById: aman.id },
      { userAId: karan.id, userBId: riya.id, status: 'accepted', requestedById: karan.id },
      { userAId: meera.id, userBId: riya.id, status: 'accepted', requestedById: meera.id },
      { userAId: neha.id, userBId: riya.id, status: 'accepted', requestedById: riya.id },
      { userAId: ishaan.id, userBId: riya.id, status: 'accepted', requestedById: ishaan.id },
      { userAId: riya.id, userBId: tara.id, status: 'pending', requestedById: tara.id },
      { userAId: dev.id, userBId: riya.id, status: 'pending', requestedById: dev.id },
      { userAId: aman.id, userBId: karan.id, status: 'accepted', requestedById: aman.id },
      { userAId: aman.id, userBId: neha.id, status: 'accepted', requestedById: aman.id },
    ],
  });

  // Notifications for Riya
  await prisma.notification.createMany({
    data: [
      {
        userId: riya.id,
        type: 'expense',
        tripId: rajasthan.id,
        text: 'Karan added Scooter rental, Pushkar · ₹1,200. Your share is ₹300.',
        tripName: 'Rajasthan, Slowly',
        ctaLabel: 'View',
        ctaHref: `/trips/${rajasthan.id}?tab=Expenses`,
      },
      {
        userId: riya.id,
        type: 'join',
        tripId: rajasthan.id,
        text: 'Neha joined the trip. She is excluded from earlier expenses by default.',
        tripName: 'Rajasthan, Slowly',
        ctaLabel: 'Members',
        ctaHref: `/trips/${rajasthan.id}?tab=Members`,
      },
      {
        userId: riya.id,
        type: 'friend',
        text: 'Tara Nair sent you a friend request.',
        tripName: 'Community',
        ctaLabel: 'Review',
        ctaHref: '/community?tab=Requests',
      },
      {
        userId: riya.id,
        type: 'settle',
        tripId: goa.id,
        text: 'Goa with the College Gang was closed. Review your settlement summary.',
        tripName: 'Goa with the College Gang',
        ctaLabel: 'Settlement',
        ctaHref: `/trips/${goa.id}/settlement`,
        readAt: new Date('2026-10-08T11:00:00Z'),
      },
    ],
  });

  // Notifications for Aman
  await prisma.notification.createMany({
    data: [
      {
        userId: aman.id,
        type: 'join',
        tripId: rajasthan.id,
        text: 'Ishaan Rao asked to join Rajasthan, Slowly.',
        tripName: 'Rajasthan, Slowly',
        ctaLabel: 'Members',
        ctaHref: `/trips/${rajasthan.id}?tab=Members`,
      },
      {
        userId: aman.id,
        type: 'expense',
        tripId: rajasthan.id,
        text: 'Riya added Day 2 dinner · ₹2,400. Your share is ₹800.',
        tripName: 'Rajasthan, Slowly',
        ctaLabel: 'View',
        ctaHref: `/trips/${rajasthan.id}?tab=Expenses`,
      },
    ],
  });

  console.log('Seeded TripSplit database with demo users, Rajasthan worked example, and community data.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
