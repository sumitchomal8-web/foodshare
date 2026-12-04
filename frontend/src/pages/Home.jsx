import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ArrowDown,
  ArrowRight,
  Check,
  History,
  Lock,
  ShieldCheck,
  Truck,
  Utensils,
} from 'lucide-react';
import { Button, Card, Pill, SectionHeader, StatusBadge, StatusJourney } from '../components/ui';
import ImageWithFallback from '../components/ImageWithFallback';

const HOW_IT_WORKS_STEPS = [
  {
    num: '01',
    status: 'AVAILABLE',
    title: 'Available',
    description:
      'Donors list surplus food with quantities, an expiry window, a food-safety checklist, and optional photos. Full street addresses remain hidden until accepted.',
  },
  {
    num: '02',
    status: 'ACCEPTED',
    title: 'Accepted',
    description:
      'Verified NGOs browse urgent listings first and claim a donation atomically—one claim per listing prevents double pickups, and full pickup directions unlock.',
  },
  {
    num: '03',
    status: 'PICKED_UP',
    title: 'Picked up',
    description:
      'At collection, the volunteer records food condition (flagging any issue for admin review) and can attach an optional pickup photo.',
  },
  {
    num: '04',
    status: 'DISTRIBUTED',
    title: 'Distributed',
    description:
      'The organization delivers meals to beneficiaries and logs the handoff with an optional delivery proof image.',
  },
  {
    num: '05',
    status: 'COMPLETED',
    title: 'Completed',
    description:
      'The rescue closes cleanly with a complete audit trail visible to the donor, assigned NGO, and platform administrators.',
  },
];

// Placeholder for future public statistics strip once backend adds a public stats endpoint.
// Do not render until live public data is available.
// function ImpactStrip() {
//   return null;
// }

export default function Home() {
  const { user } = useAuth();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);

  const donateHref = user?.role === 'DONOR' ? '/donor/create' : '/register';
  const ngoHref = user?.role === 'NGO' ? '/ngo' : '/register';
  const activeStep = HOW_IT_WORKS_STEPS[activeStepIndex];

  const scrollToWhy = () => {
    document.getElementById('why-foodshare')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-4">
      {/* 1. Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 md:pt-8">
        <div className="relative overflow-hidden rounded-3xl min-h-[540px] md:min-h-[80vh] flex flex-col justify-end bg-gradient-to-br from-forest via-[#1E3F29] to-ink p-6 sm:p-10 md:p-14">
          {!heroImgFailed && (
            <img
              src="/images/hero.jpg"
              alt="Fresh surplus meals prepared for community food rescue"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/55 to-ink/20"
          />

          <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-8 animate-fade-up">
            <div className="max-w-3xl space-y-5">
              <Pill variant="mint">Surplus food rescue</Pill>
              <h1 className="text-[clamp(2.75rem,8vw,6.5rem)] font-extrabold tracking-tight leading-[0.95] text-white">
                Good food deserves another chance.
              </h1>
              <p className="text-base sm:text-lg text-white/90 max-w-2xl leading-relaxed">
                FoodShare connects people with surplus food to verified NGOs who can get it to those who need it.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button as={Link} to={donateHref} variant="secondary" size="lg">
                  <span>Donate food</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
                <Button
                  as={Link}
                  to={ngoHref}
                  variant="ghost"
                  size="lg"
                  className="bg-surface/95 hover:bg-surface text-ink border-transparent"
                >
                  I'm an NGO
                </Button>
              </div>
            </div>

            <button
              type="button"
              onClick={scrollToWhy}
              aria-label="Scroll to Why FoodShare"
              className="self-end inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface text-ink hover:bg-mint transition shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint"
            >
              <ArrowDown className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. Why FoodShare */}
      <section
        id="why-foodshare"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 space-y-10"
      >
        <SectionHeader
          pill="Why FoodShare"
          title="Built for safe, accountable handoffs"
          description="Every listing follows a transparent process designed to protect food quality, donor privacy, and timely delivery."
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card hover className="space-y-4">
            <div className="w-11 h-11 rounded-2xl bg-mint text-forest flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-xl font-bold text-ink">Verified organisations only</h3>
            <p className="text-sm text-ink-soft leading-relaxed">
              NGOs are approved by an admin and show their FSSAI registration number before accepting any listing.
            </p>
          </Card>

          <Card hover className="space-y-4">
            <div className="w-11 h-11 rounded-2xl bg-mint text-forest flex items-center justify-center">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-xl font-bold text-ink">Your address stays private</h3>
            <p className="text-sm text-ink-soft leading-relaxed">
              Full street address is shown only to the NGO that accepts your listing—browsing accounts see only the city and pincode.
            </p>
          </Card>

          <Card hover className="space-y-4">
            <div className="w-11 h-11 rounded-2xl bg-mint text-forest flex items-center justify-center">
              <History className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-xl font-bold text-ink">Every step is tracked</h3>
            <p className="text-sm text-ink-soft leading-relaxed">
              From listing to delivery, each status update is timestamped with a visible history and optional photo proof.
            </p>
          </Card>
        </div>
      </section>

      {/* 3. How it works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 space-y-10 border-t border-line">
        <SectionHeader
          pill="How it works"
          title="Five clear steps from kitchen to community"
          description="Select or hover any stage below to preview what happens and how statuses advance."
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-2">
            {HOW_IT_WORKS_STEPS.map((step, idx) => {
              const isActive = idx === activeStepIndex;
              return (
                <button
                  key={step.status}
                  type="button"
                  onClick={() => setActiveStepIndex(idx)}
                  onMouseEnter={() => setActiveStepIndex(idx)}
                  aria-current={isActive ? 'step' : undefined}
                  className={`w-full min-h-[56px] flex items-center justify-between gap-4 px-5 py-3.5 rounded-2xl border text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                    isActive
                      ? 'bg-mint border-forest/30 text-ink shadow-sm'
                      : 'bg-surface border-line text-ink-soft hover:text-ink hover:bg-surface/80'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <span
                      className={`text-xs font-extrabold tracking-widest ${
                        isActive ? 'text-forest' : 'text-ink-soft'
                      }`}
                    >
                      {step.num}
                    </span>
                    <span className="text-base font-bold text-ink">{step.title}</span>
                  </div>
                  <ArrowRight
                    className={`w-4 h-4 transition-transform ${
                      isActive ? 'text-forest translate-x-0.5' : 'text-ink-soft/50'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          <Card className="lg:col-span-7 space-y-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Pill variant="neutral">Step {activeStep.num}</Pill>
              <StatusBadge status={activeStep.status} />
            </div>

            <div className="space-y-3">
              <h3 className="text-2xl md:text-3xl font-bold text-ink tracking-tight">
                {activeStep.title}
              </h3>
              <p className="text-base text-ink-soft leading-relaxed">
                {activeStep.description}
              </p>
            </div>

            <div className="pt-4 border-t border-line">
              <StatusJourney status={activeStep.status} />
            </div>
          </Card>
        </div>
      </section>

      {/* 4. For donors / For NGOs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card variant="dark" className="flex flex-col justify-between space-y-6 md:p-8">
            <div className="space-y-5">
              <ImageWithFallback
                src="/images/donor.jpg"
                alt="Surplus food packed safely in sealed containers by a donor"
                fallbackBg="bg-white/10 text-mint"
                fallbackIcon={Utensils}
              />
              <Pill variant="mint">For donors</Pill>
              <h2 className="text-3xl font-bold tracking-tight text-white">
                Post surplus food in under a minute
              </h2>
              <ul className="space-y-2.5 text-sm text-white/85">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-mint mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <span>Repeat your previous listing details with one click.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-mint mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <span>Confirm freshness and storage temperature using the built-in checklist.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-mint mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <span>Track pickup and delivery timestamps and optional proof photos.</span>
                </li>
              </ul>
            </div>

            <div>
              <Button as={Link} to={donateHref} variant="secondary" size="lg">
                Start donating
              </Button>
            </div>
          </Card>

          <Card variant="mint" className="flex flex-col justify-between space-y-6 md:p-8">
            <div className="space-y-5">
              <ImageWithFallback
                src="/images/ngo.jpg"
                alt="NGO volunteer coordinating food collection and community delivery"
                fallbackBg="bg-forest/15 text-forest"
                fallbackIcon={Truck}
              />
              <Pill variant="dark">For NGOs</Pill>
              <h2 className="text-3xl font-bold tracking-tight text-ink">
                Claim nearby rescues with zero overlap
              </h2>
              <ul className="space-y-2.5 text-sm text-ink/85">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-forest mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <span>Listings are sorted by soonest expiry so perishable meals move first.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-forest mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <span>Filter by city or food type and lock in claims atomically.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-forest mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <span>Update pickup, distribution, and completion from one workspace.</span>
                </li>
              </ul>
            </div>

            <div>
              <Button as={Link} to={ngoHref} variant="primary" size="lg">
                Register your organisation
              </Button>
            </div>
          </Card>
        </div>
      </section>

      {/* ImpactStrip is intentionally omitted until a public backend stats endpoint exists */}

      {/* 5. Closing CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <Card variant="mint" className="p-8 md:p-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <Pill variant="neutral">Get started</Pill>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-ink">
              Surplus food should feed people, not bins.
            </h2>
          </div>
          <Button as={Link} to={donateHref} variant="primary" size="lg" className="flex-shrink-0">
            <span>Donate food</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </Card>
      </section>
    </div>
  );
}
