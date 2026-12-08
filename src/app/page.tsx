import Link from 'next/link';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { PrimaryPillLink } from '@/components/ui/PillButton';
import { GuestDemoButton } from '@/components/public/GuestDemoButton';
import { LandingTransportTeaser } from '@/components/public/LandingTransportTeaser';
import { CURATED_PHOTOS } from '@/lib/adapters/images';

const FEATURES = [
  {
    title: 'Plan together',
    desc: 'Build multi-stop routes, set dates and shape the itinerary as a group. Everyone sees the same plan.',
    label: 'Itinerary · Routes',
    img: CURATED_PHOTOS.planning,
    icon: 'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM6 15V9a4 4 0 0 1 4-4h2M18 9v6a4 4 0 0 1-4 4h-2',
  },
  {
    title: 'Stay connected',
    desc: 'Bring friends into one shared space, open trips to your circle and keep plans in one place.',
    label: 'Friends · Open trips',
    img: CURATED_PHOTOS.friends,
    icon: 'M16 20v-1.5A3.5 3.5 0 0 0 12.5 15h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM20 20v-1.5a3.5 3.5 0 0 0-2.5-3.35M15.5 4.15a3.5 3.5 0 0 1 0 6.7',
  },
  {
    title: 'Track expenses',
    desc: 'Log a shared cost in seconds and always know who paid, for what and for whom.',
    label: 'Shared ledger',
    img: CURATED_PHOTOS.ledger,
    icon: 'M4 7.5A2.5 2.5 0 0 1 6.5 5H18v4M4 7.5v10A2.5 2.5 0 0 0 6.5 20H20V9H6.5A2.5 2.5 0 0 1 4 7.5ZM16 14.5h.01',
  },
  {
    title: 'Settle simply',
    desc: 'See every balance and a short list of who pays whom.',
    label: 'Balances · Settle up',
    img: CURATED_PHOTOS.settle,
    icon: 'M4 8h13l-3.5-3.5M20 16H7l3.5 3.5',
  },
];

const OPEN_TRIPS = [
  { img: CURATED_PHOTOS.kerala, title: 'Kerala Backwaters', meta: 'Open · 2 spots left', by: "Aarav's trip · 12 – 17 Mar" },
  { img: CURATED_PHOTOS.manali, title: 'Manali & Spiti', meta: 'Open · 4 going', by: "Meera's trip · 6 – 14 Jun" },
  { img: CURATED_PHOTOS.goa, title: 'Goa, Off-season', meta: 'Open · 5 going', by: "Kabir's trip · 2 – 6 Jul" },
  { img: CURATED_PHOTOS.kashmir, title: 'Kashmir, Slowly', meta: 'Open · 3 going', by: "Ishaan's trip · 18 – 25 Apr" },
  { img: CURATED_PHOTOS.udaipur, title: 'Udaipur & Lakes', meta: 'Open · 1 spot left', by: "Neha's trip · Oct" },
  { img: CURATED_PHOTOS.pushkar, title: 'Pushkar Fair', meta: 'Open · 4 going', by: "Aman's trip · Nov" },
];

const STEPS = [
  { n: '01', verb: 'Create', title: 'Start a trip.', desc: 'Name it, pick your stops and dates. TripSplit lays out the route and the legs between stops.' },
  { n: '02', verb: 'Invite', title: 'Invite friends.', desc: 'Invite friends directly or open the trip so your circle can ask to come along.' },
  { n: '03', verb: 'Travel', title: 'Log as you go.', desc: 'Add a cost the moment it happens. Pick who paid and who shared.' },
  { n: '04', verb: 'Settle', title: 'Settle up at the end.', desc: 'One summary of who owes whom, with a short list of payments.' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F5EEE4] text-[#231510] overflow-x-hidden">
      <PublicHeader active="landing" />

      <main id="main-content">
        {/* Hero */}
        <section className="max-w-[1320px] mx-auto px-5 md:px-12 pt-10 grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-[#FFFBF4] rounded-[32px] p-9 sm:p-14 lg:p-20 flex flex-col justify-center gap-8">
            <div className="ts-reveal flex items-center gap-3 text-[13px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium">
              <span aria-hidden="true" className="w-[7px] h-[7px] rounded-full bg-[#C28A5C]" />
              <span>Group trips, planned &amp; shared</span>
            </div>

            <h1
              className="ts-reveal m-0 text-[clamp(48px,6.2vw,92px)] leading-[0.95] tracking-[-0.05em] font-medium text-balance"
              style={{ fontStretch: '92%' }}
            >
              <span className="block">Make memories,</span>
              <span className="block">
                not <em className="italic text-[#7B3A1D]">calculations.</em>
              </span>
            </h1>

            <p className="ts-reveal m-0 text-[clamp(17px,1.5vw,21px)] leading-[1.6] text-[#6E5A4C] max-w-[560px] text-pretty">
              Plan the journey together, find better ways to get there and keep everyone&apos;s
              spending in sync, so the only thing you settle on is the next trip.
            </p>

            <div className="ts-reveal flex flex-col items-start gap-3.5">
              <PrimaryPillLink href="/auth?mode=signup" size="lg">
                Start planning
              </PrimaryPillLink>
              <GuestDemoButton className="inline-flex items-center gap-5 pl-7 pr-[6px] py-[6px] rounded-full border border-[#3B1A12] bg-[#F7EFE5] text-[#231510] text-[17px] font-medium hover:bg-[#EFE2D2] transition-colors duration-300 min-h-[54px]">
                <span>Explore as guest</span>
                <span className="w-[42px] h-[42px] rounded-full bg-[#3B1A12] grid place-items-center">
                  <span className="w-[6px] h-[6px] rounded-full bg-[#FFF8EE]" />
                </span>
              </GuestDemoButton>
            </div>

            <GuestDemoButton
              redirectTo="/trips/trip_rajasthan"
              className="ts-reveal inline-flex items-center gap-4 p-2 pr-7 rounded-full bg-[#F3EADF] hover:bg-[#EBDDCA] transition-colors self-start text-left"
            >
              <div className="flex shrink-0">
                <img
                  src={CURATED_PHOTOS.jaipur}
                  alt=""
                  className="w-[52px] h-[52px] rounded-full object-cover border-[3px] border-[#F3EADF]"
                />
                <img
                  src={CURATED_PHOTOS.rajasthan}
                  alt=""
                  className="w-[52px] h-[52px] rounded-full object-cover border-[3px] border-[#F3EADF] -ml-[18px]"
                />
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[12px] tracking-[0.2em] uppercase text-[#6E5A4C]">
                  Sample trip · Guest demo
                </span>
                <span className="text-[16px] text-[#231510]">
                  Rajasthan, Slowly · 4 friends · 4 cities
                </span>
              </div>
            </GuestDemoButton>
          </div>

          <div className="relative rounded-[32px] overflow-hidden min-h-[480px] lg:min-h-[620px] bg-[#C9A988]">
            <img
              src={CURATED_PHOTOS.jaipur}
              alt="Hawa Mahal, Jaipur"
              className="ts-kenburns absolute inset-0 w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#231510]/40"
            />
            <div className="ts-reveal absolute left-5 bottom-5 right-5 sm:right-auto max-w-[380px] p-5 sm:p-6 rounded-[22px] bg-[#3A1A12]/55 backdrop-blur-[16px] border border-[#FFF0DE]/20 text-[#FFF8EE] flex flex-col gap-2">
              <span className="text-[12px] tracking-[0.2em] uppercase text-[#FFF8EE]/85">
                Jaipur, Rajasthan
              </span>
              <span className="text-[19px] leading-[1.45]">
                Four friends, four cities and one shared ledger that never needed a spreadsheet.
              </span>
            </div>
          </div>
        </section>

        {/* Features */}
        <section
          id="features"
          className="max-w-[1320px] mx-auto px-5 md:px-12 pt-[clamp(80px,10vw,150px)]"
        >
          <div className="flex flex-col gap-5 max-w-[820px] mb-14">
            <div className="flex items-center gap-3 text-[13px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium">
              <span aria-hidden="true" className="w-[7px] h-[7px] rounded-full bg-[#C28A5C]" />
              <span>What TripSplit does</span>
            </div>
            <h2
              className="m-0 text-[clamp(38px,4.6vw,68px)] leading-[1] tracking-[-0.045em] font-medium text-balance"
              style={{ fontStretch: '92%' }}
            >
              One shared place for the whole trip.
            </h2>
            <p className="m-0 text-[19px] leading-[1.6] text-[#6E5A4C] max-w-[640px]">
              From the first idea in the group chat to the last balance settled, every stop, every
              person and every rupee lives in the trip itself.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="ts-arch-card bg-[#FFFBF4] rounded-[28px] p-7 grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_148px] gap-6 items-stretch"
              >
                <div className="flex flex-col gap-3.5 py-1">
                  <div className="w-[46px] h-[46px] rounded-full bg-[#F1E6D8] grid place-items-center text-[#7B3A1D]">
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d={f.icon} />
                    </svg>
                  </div>
                  <h3 className="m-0 mt-2 text-[28px] leading-[1.1] tracking-[-0.035em] font-medium">
                    {f.title}
                  </h3>
                  <p className="m-0 text-[16px] leading-[1.6] text-[#6E5A4C] text-pretty">
                    {f.desc}
                  </p>
                  <span className="mt-auto pt-3 text-[12px] tracking-[0.2em] uppercase text-[#7B3A1D]">
                    {f.label}
                  </span>
                </div>
                <div className="ts-arch-wrap bg-[#E8D8C4] min-h-[200px]">
                  <img
                    src={f.img}
                    alt=""
                    className="ts-zoom-img w-full h-full object-cover"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Transport comparison teaser */}
        <section className="max-w-[1320px] mx-auto px-5 md:px-12 pt-[clamp(80px,10vw,150px)] grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-20 items-center">
          <div className="ts-arch-wrap ts-arch-self relative aspect-[4/5] rounded-[24px] bg-[#D9C2A5]">
            <img
              src={CURATED_PHOTOS.roadtrip}
              alt="Desert highway road trip"
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-3 text-[13px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium">
              <span aria-hidden="true" className="w-[7px] h-[7px] rounded-full bg-[#C28A5C]" />
              <span>Smart travel planning</span>
            </div>
            <h2
              className="m-0 text-[clamp(38px,4.4vw,64px)] leading-[1] tracking-[-0.045em] font-medium text-balance"
              style={{ fontStretch: '92%' }}
            >
              Better ways to get there, <em className="italic text-[#7B3A1D]">explained.</em>
            </h2>
            <p className="m-0 text-[19px] leading-[1.6] text-[#6E5A4C] text-pretty">
              For every leg of the route, TripSplit compares trains, flights and road trips against
              what your group cares about, and tells you why it suggests one. You still choose.
            </p>
            <LandingTransportTeaser />
          </div>
        </section>

        {/* Open trips marquee */}
        <section
          id="open-trips"
          className="mt-[clamp(80px,10vw,150px)] bg-[#3A1810] text-[#FFF8EE] py-[clamp(76px,9vw,130px)]"
        >
          <div className="max-w-[1000px] mx-auto px-5 md:px-12 flex flex-col items-center text-center gap-5">
            <div className="flex items-center gap-3 text-[13px] tracking-[0.22em] uppercase text-[#FFF8EE]/85 font-medium">
              <span aria-hidden="true" className="w-[7px] h-[7px] rounded-full bg-[#C28A5C]" />
              <span>Open trips</span>
            </div>
            <h2
              className="m-0 text-[clamp(38px,4.8vw,72px)] leading-[1] tracking-[-0.045em] font-medium text-balance"
              style={{ fontStretch: '92%' }}
            >
              Say yes to the trip your friends already planned.
            </h2>
            <p className="m-0 text-[19px] leading-[1.6] text-[#FFF8EE]/80 max-w-[680px]">
              Mark a trip as open and your friends can find it, see who&apos;s going and ask to
              join. No more forwarding itineraries around five group chats.
            </p>
          </div>

          <div className="mt-14 overflow-hidden">
            <div className="ts-marquee flex gap-5 w-max px-3">
              {[...OPEN_TRIPS, ...OPEN_TRIPS].map((o, idx) => (
                <div
                  key={`${o.title}-${idx}`}
                  className="relative w-[290px] sm:w-[310px] h-[420px] rounded-[26px] overflow-hidden shrink-0 bg-[#5A2C1C]"
                >
                  <img
                    src={o.img}
                    alt={o.title}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute left-3.5 right-3.5 bottom-3.5 p-5 rounded-[18px] bg-[#3A1810]/55 backdrop-blur-[14px] border border-[#FFF0DE]/20 flex flex-col gap-1.5">
                    <span className="text-[11px] tracking-[0.2em] uppercase text-[#FFF8EE]/85">
                      {o.meta}
                    </span>
                    <span className="text-[26px] leading-[1.1] tracking-[-0.035em] font-medium">
                      {o.title}
                    </span>
                    <span className="text-[14px] text-[#FFF8EE]/85">{o.by}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-center mt-12">
            <GuestDemoButton
              redirectTo="/community"
              className="inline-flex items-center gap-5 pl-6 pr-1.5 py-1.5 rounded-full border border-[#FFF8EE]/50 text-[#FFF8EE] text-[16px] font-medium hover:bg-[#FFF8EE]/10 transition-colors min-h-[52px]"
            >
              <span>See what friends are planning</span>
              <span className="w-[40px] h-[40px] rounded-full bg-[#FFF8EE] grid place-items-center">
                <span className="w-[6px] h-[6px] rounded-full bg-[#3B1A12]" />
              </span>
            </GuestDemoButton>
          </div>
        </section>

        {/* Four steps */}
        <section className="bg-[#EBDDCA] py-[clamp(80px,10vw,140px)]">
          <div className="max-w-[1320px] mx-auto px-5 md:px-12">
            <div className="flex flex-wrap justify-between items-end gap-8 mb-14">
              <div className="flex flex-col gap-5">
                <div className="flex items-center gap-3 text-[13px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium">
                  <span aria-hidden="true" className="w-[7px] h-[7px] rounded-full bg-[#C28A5C]" />
                  <span>How it works</span>
                </div>
                <h2
                  className="m-0 text-[clamp(38px,4.6vw,68px)] leading-[1] tracking-[-0.045em] font-medium"
                  style={{ fontStretch: '92%' }}
                >
                  Four steps, start to finish.
                </h2>
              </div>
              <PrimaryPillLink href="/how-it-works" variant="sand">
                See the full walkthrough
              </PrimaryPillLink>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {STEPS.map((s) => (
                <div
                  key={s.n}
                  className="bg-[#FFFBF4] rounded-[28px] p-7 sm:p-8 flex flex-col gap-3.5 min-h-[280px]"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-[15px] tracking-[0.12em] text-[#7B3A1D] font-medium">
                      {s.n}
                    </span>
                    <span className="text-[12px] tracking-[0.2em] uppercase text-[#6E5A4C]">
                      {s.verb}
                    </span>
                  </div>
                  <h3 className="m-0 mt-auto text-[28px] leading-[1.1] tracking-[-0.035em] font-medium">
                    {s.title}
                  </h3>
                  <p className="m-0 text-[16px] leading-[1.6] text-[#6E5A4C] text-pretty">
                    {s.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="max-w-[1320px] mx-auto px-5 md:px-12 py-[clamp(64px,8vw,120px)]">
          <div className="relative rounded-[36px] overflow-hidden min-h-[500px] grid place-items-center bg-[#5B6B5A]">
            <img
              src={CURATED_PHOTOS.lake}
              alt="Boat on a mountain lake"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#231510]/20 to-[#231510]/60"
            />
            <div className="relative flex flex-col items-center text-center gap-6 px-6 py-12 text-[#FFF8EE]">
              <div className="flex items-center gap-3 text-[13px] tracking-[0.22em] uppercase text-[#FFF8EE]/90 font-medium">
                <span aria-hidden="true" className="w-[7px] h-[7px] rounded-full bg-[#E0B48A]" />
                <span>Start planning</span>
              </div>
              <h2
                className="m-0 text-[clamp(42px,5.6vw,84px)] leading-[0.98] tracking-[-0.05em] font-medium max-w-[820px] text-balance"
                style={{ fontStretch: '92%' }}
              >
                Your next trip starts <em className="italic">here.</em>
              </h2>
              <p className="m-0 text-[19px] leading-[1.6] text-[#FFF8EE]/88 max-w-[520px]">
                Create a trip, invite your friends and keep everything in one place.
              </p>
              <div className="flex flex-wrap justify-center gap-3.5 mt-2">
                <PrimaryPillLink href="/auth?mode=signup" variant="cream" size="lg">
                  Create your first trip
                </PrimaryPillLink>
                <GuestDemoButton className="inline-flex items-center px-7 h-[56px] rounded-full border border-[#FFF8EE]/65 text-[#FFF8EE] text-[17px] font-medium hover:bg-[#FFF8EE]/15 transition-colors">
                  Explore as guest
                </GuestDemoButton>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E6D9C8]">
        <div className="max-w-[1320px] mx-auto px-5 md:px-12 pt-14 pb-10 flex flex-col gap-12">
          <div className="flex flex-wrap justify-between gap-8">
            <div className="flex flex-col gap-2.5 max-w-[360px]">
              <span className="text-[22px] tracking-[-0.03em] font-medium">
                Plan together. Split fairly.
              </span>
              <span className="text-[15px] leading-[1.6] text-[#6E5A4C]">
                A shared home for group trips: the route, the people and the money.
              </span>
            </div>
            <nav aria-label="Footer" className="flex flex-wrap gap-7 text-[15px] items-start">
              <Link href="/how-it-works" className="hover:text-[#7B3A1D]">
                How it works
              </Link>
              <Link href="/#features" className="hover:text-[#7B3A1D]">
                Features
              </Link>
              <Link href="/#open-trips" className="hover:text-[#7B3A1D]">
                Open trips
              </Link>
              <Link href="/auth?mode=login" className="hover:text-[#7B3A1D]">
                Sign in
              </Link>
            </nav>
          </div>
          <div
            aria-hidden="true"
            className="text-[clamp(52px,14vw,190px)] leading-[0.82] tracking-[0.18em] font-medium text-[#E8D9C6] text-center pl-[0.18em] select-none"
          >
            TRIPSPLIT
          </div>
          <div className="flex justify-between flex-wrap gap-3 text-[13px] text-[#6E5A4C]">
            <span>© 2026 TripSplit</span>
            <span>Deterministic paise ledger · No hidden fees</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
