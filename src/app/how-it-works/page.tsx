import Link from 'next/link';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { PrimaryPillLink } from '@/components/ui/PillButton';
import { GuestDemoButton } from '@/components/public/GuestDemoButton';
import {
  EqualSplitCalculator,
  FaqAccordion,
} from '@/components/public/HowItWorksInteractive';
import { CURATED_PHOTOS } from '@/lib/adapters/images';

const STEPS = [
  {
    n: '01',
    title: 'Create a trip.',
    body: 'Name it, add an origin, a destination and any stops in between, pick dates and one base currency. It only takes a few short steps.',
    img: CURATED_PHOTOS.planning,
    alt: 'Trip route map and notebook',
    caption: 'You become the trip admin. Everything stays editable.',
    points: [
      'Name, route, dates and currency',
      'Intermediate stops, in any order',
      'Save as a draft and finish later',
    ],
  },
  {
    n: '02',
    title: 'Invite your friends.',
    body: "Share an invite link or a six-letter join code. Each person's join time is recorded, so late joiners only pay for what happens after they arrive.",
    img: CURATED_PHOTOS.rajasthan,
    alt: 'Fort walls in Rajasthan',
    caption: 'Join code RJ7K2Q · 4 people going',
    points: [
      'Admin and member roles',
      'Recorded join and leave times',
      'Optional approval for join requests',
    ],
  },
  {
    n: '03',
    title: 'Plan the route together.',
    body: 'Stops hold arrival and departure times, notes and plans. Each leg between two stops has its own travel mode: train, cab, bus, flight, bike or walking.',
    img: CURATED_PHOTOS.jaipur,
    alt: 'Hawa Mahal, Jaipur',
    caption: 'Delhi → Jaipur by train · Jaipur → Pushkar by cab',
    points: [
      'Insert, remove and reorder stops',
      'Confirm modes when legs change',
      'Compare transport and find places to visit',
    ],
  },
  {
    n: '04',
    title: 'Add costs, settle at the end.',
    body: 'Add expenses as they happen, or add fixed costs before you leave. Split equally or by exact amounts. When the admin closes the trip, TripSplit shows who pays whom.',
    img: CURATED_PHOTOS.roadtrip,
    alt: 'Camper van on a desert road',
    caption: 'Riya pays Aman ₹1,700 · Karan pays Aman ₹2,900',
    points: [
      'Stay, Food, Transport, Activities, Shopping, Other',
      'Running balances as you go',
      'Category and day-wise analytics at the end',
    ],
  },
];

const RULES = [
  ['Equal split', 'Divided among the selected people, leftover paise allocated in member order.'],
  ['Exact split', 'Each share is entered by hand and must add up to the total.'],
  ["Payer's own share", 'Counts as their own spend. Nobody owes themselves.'],
  ['Saved shares', "Old expenses never recalculate from today's member list."],
];

const EXAMPLE_EXPENSES = [
  { t: 'Jaipur hotel', p: 'Aman', s: 'Aman, Riya, Karan', a: '₹9,000', each: '₹3,000' },
  { t: 'Day 2 dinner', p: 'Riya', s: 'Aman, Riya, Karan', a: '₹2,400', each: '₹800' },
  { t: 'Day 4 rental', p: 'Karan', s: 'all four, incl. Neha', a: '₹1,200', each: '₹300' },
];

const EXAMPLE_BALANCES = [
  { n: 'Aman', p: '₹9,000', c: '₹4,100', net: '+₹4,900', color: '#2F5E44' },
  { n: 'Riya', p: '₹2,400', c: '₹4,100', net: '−₹1,700', color: '#7B3A1D' },
  { n: 'Karan', p: '₹1,200', c: '₹4,100', net: '−₹2,900', color: '#7B3A1D' },
  { n: 'Neha', p: '₹0', c: '₹300', net: '−₹300', color: '#7B3A1D' },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-[#F5EEE4] text-[#231510]">
      <PublicHeader active="how-it-works" />

      <main id="main-content">
        <section className="max-w-[1320px] mx-auto px-5 md:px-12 pt-[clamp(56px,8vw,110px)] pb-14 flex flex-col items-center text-center gap-6">
          <div className="flex items-center gap-3 text-[13px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium">
            <span aria-hidden="true" className="w-[7px] h-[7px] rounded-full bg-[#C28A5C]" />
            <span>How it works</span>
          </div>
          <h1
            className="m-0 text-[clamp(44px,6.8vw,100px)] leading-[0.94] tracking-[-0.055em] font-medium max-w-[1000px] text-balance"
            style={{ fontStretch: '88%' }}
          >
            Plan together. Travel further. <em className="italic text-[#7B3A1D]">Split fairly.</em>
          </h1>
          <p className="m-0 text-[clamp(17px,1.5vw,21px)] leading-[1.6] text-[#6E5A4C] max-w-[620px] text-pretty">
            Group trips scatter across chats, spreadsheets and notes. TripSplit keeps the route,
            the plan and the costs in one shared place, then works out who pays whom at the end.
          </p>
        </section>

        <section className="max-w-[1320px] mx-auto px-5 md:px-12 flex flex-col gap-[clamp(56px,8vw,110px)]">
          {STEPS.map((s, idx) => (
            <div
              key={s.n}
              className={`flex flex-wrap gap-8 lg:gap-20 items-center ${
                idx % 2 === 1 ? 'md:flex-row-reverse' : 'md:flex-row'
              }`}
            >
              <div className="ts-arch-wrap ts-arch-self flex-1 basis-[340px] relative aspect-[5/6] max-h-[520px] rounded-[24px] bg-[#D9C2A5]">
                <img
                  src={s.img}
                  alt={s.alt}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute left-4 right-4 bottom-4 px-5 py-4 rounded-[18px] bg-[#3A1A12]/55 backdrop-blur-[14px] border border-[#FFF0DE]/20 text-[#FFF8EE] text-[15px] leading-[1.45]">
                  {s.caption}
                </div>
              </div>

              <div className="flex-1 basis-[340px] flex flex-col gap-5">
                <span className="text-[clamp(60px,6.5vw,100px)] leading-[0.82] tracking-[-0.06em] font-medium text-[#D6C1A6]">
                  {s.n}
                </span>
                <h2
                  className="m-0 text-[clamp(32px,3.8vw,56px)] leading-[1] tracking-[-0.045em] font-medium"
                  style={{ fontStretch: '92%' }}
                >
                  {s.title}
                </h2>
                <p className="m-0 text-[18px] leading-[1.6] text-[#6E5A4C] max-w-[520px]">
                  {s.body}
                </p>
                <div className="flex flex-col max-w-[520px]">
                  {s.points.map((pt) => (
                    <div
                      key={pt}
                      className="flex gap-3 items-baseline py-3 border-t border-[#E6D9C8] text-[16px]"
                    >
                      <span
                        aria-hidden="true"
                        className="w-[6px] h-[6px] rounded-full bg-[#C28A5C] shrink-0 -translate-y-0.5"
                      />
                      <span>{pt}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* Interactive Equal Split Calculator */}
        <section className="max-w-[1320px] mx-auto px-5 md:px-12 pt-[clamp(80px,10vw,140px)]">
          <div className="bg-[#3B1A12] text-[#FFF8EE] rounded-[36px] p-7 sm:p-14 lg:p-16 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <div className="flex flex-col gap-5">
              <span className="text-[13px] tracking-[0.22em] uppercase text-[#E0B48A]">
                Fair by design
              </span>
              <h2
                className="m-0 text-[clamp(34px,4.4vw,62px)] leading-[1] tracking-[-0.045em] font-medium"
                style={{ fontStretch: '92%' }}
              >
                Every paisa adds up.
              </h2>
              <p className="m-0 text-[18px] leading-[1.6] text-[#FFF8EE]/82 max-w-[480px]">
                Money is counted in whole paise. When an amount doesn&apos;t divide evenly, the
                leftover paise go to the first people in member order. It works the same way every
                time, so the shares always add back to the total.
              </p>
              <div className="flex flex-col">
                {RULES.map(([k, v]) => (
                  <div
                    key={k}
                    className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.5fr)] gap-4 py-3.5 border-t border-[#FFF8EE]/16 text-[15px]"
                  >
                    <span className="text-[#E0B48A]">{k}</span>
                    <span className="text-[#FFF8EE]/90 leading-[1.5]">{v}</span>
                  </div>
                ))}
              </div>
            </div>

            <EqualSplitCalculator />
          </div>
        </section>

        {/* Worked example */}
        <section className="max-w-[1320px] mx-auto px-5 md:px-12 pt-[clamp(80px,10vw,140px)] flex flex-col gap-8">
          <div className="flex flex-col gap-3.5 max-w-[760px]">
            <div className="flex items-center gap-3 text-[13px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium">
              <span aria-hidden="true" className="w-[7px] h-[7px] rounded-full bg-[#C28A5C]" />
              <span>A worked example</span>
            </div>
            <h2
              className="m-0 text-[clamp(34px,4.4vw,62px)] leading-[1] tracking-[-0.045em] font-medium"
              style={{ fontStretch: '92%' }}
            >
              Neha joins on day 4.
            </h2>
            <p className="m-0 text-[18px] leading-[1.6] text-[#6E5A4C]">
              Aman, Riya and Karan set off from Delhi. Neha catches up in Pushkar. She isn&apos;t
              charged for the hotel or dinner that happened before she joined, unless an admin adds
              her.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-[#FFFBF4] rounded-[28px] p-6 flex flex-col">
              <span className="text-[12px] tracking-[0.22em] uppercase text-[#6E5A4C] font-medium pb-3">
                Expenses
              </span>
              {EXAMPLE_EXPENSES.map((e) => (
                <div
                  key={e.t}
                  className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-3.5 border-t border-[#EEE3D5]"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[16px] font-medium">{e.t}</span>
                    <span className="text-[13px] text-[#6E5A4C]">
                      Paid by {e.p} · shared by {e.s}
                    </span>
                  </div>
                  <div className="flex flex-col items-end gap-0.5">
                    <span className="text-[16px] font-medium">{e.a}</span>
                    <span className="text-[13px] text-[#6E5A4C]">{e.each} each</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-[#FFFBF4] rounded-[28px] p-6 flex flex-col">
              <div className="grid grid-cols-[minmax(0,1.1fr)_repeat(3,minmax(0,1fr))] gap-2 text-[12px] tracking-[0.12em] uppercase text-[#6E5A4C] pb-3">
                <span>Person</span>
                <span className="text-right">Paid</span>
                <span className="text-right">Consumed</span>
                <span className="text-right">Net</span>
              </div>
              {EXAMPLE_BALANCES.map((b) => (
                <div
                  key={b.n}
                  className="grid grid-cols-[minmax(0,1.1fr)_repeat(3,minmax(0,1fr))] gap-2 py-3.5 border-t border-[#EEE3D5] text-[15px]"
                >
                  <span className="font-medium">{b.n}</span>
                  <span className="text-right">{b.p}</span>
                  <span className="text-right">{b.c}</span>
                  <span className="text-right font-medium" style={{ color: b.color }}>
                    {b.net}
                  </span>
                </div>
              ))}
              <div className="mt-auto p-4 rounded-[16px] bg-[#F3EADF] text-[15px] leading-[1.6]">
                Riya pays Aman <strong className="font-medium">₹1,700</strong>. Karan pays Aman{' '}
                <strong className="font-medium">₹2,900</strong>. Neha pays Aman{' '}
                <strong className="font-medium">₹300</strong>. Total ₹12,600. Credits and debts
                both come to ₹4,900.
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="max-w-[980px] mx-auto px-5 md:px-12 pt-[clamp(80px,10vw,140px)] flex flex-col gap-6">
          <h2 className="m-0 text-[clamp(34px,4vw,54px)] leading-[1] tracking-[-0.045em] font-medium">
            Good to know
          </h2>
          <FaqAccordion />
        </section>

        {/* Closing CTA */}
        <section className="max-w-[1320px] mx-auto px-5 md:px-12 py-[clamp(64px,8vw,120px)]">
          <div className="relative rounded-[36px] overflow-hidden min-h-[420px] grid place-items-center bg-[#5B6B5A]">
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
              <h2
                className="m-0 text-[clamp(38px,5vw,74px)] leading-[0.98] tracking-[-0.05em] font-medium max-w-[760px]"
                style={{ fontStretch: '90%' }}
              >
                Planning a trip with friends?
              </h2>
              <div className="flex flex-wrap justify-center gap-3">
                <PrimaryPillLink href="/auth?mode=signup" variant="cream" size="lg">
                  Create a trip
                </PrimaryPillLink>
                <GuestDemoButton
                  redirectTo="/trips/trip_rajasthan"
                  className="inline-flex items-center px-7 h-[56px] rounded-full border border-[#FFF8EE]/65 text-[#FFF8EE] text-[17px] font-medium hover:bg-[#FFF8EE]/15 transition-colors"
                >
                  Explore the demo trip
                </GuestDemoButton>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
