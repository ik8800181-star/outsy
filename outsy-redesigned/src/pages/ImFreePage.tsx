import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Check,
  Clock,
  Compass,
  MapPin,
  RefreshCw,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { GLOBAL_CITIES, INTEREST_OPTIONS } from '../data/catalog';
import { useOutsy } from '../context/OutsyContext';
import { recommendActivities } from '../lib/recommendationEngine';
import { Activity, EnergyLevel, InterestTag, PlannerAnswers } from '../types/outsy';
import { Button, ResilientImage } from '../components/ui/Primitives';

const TIME_OPTIONS: Array<{ value: PlannerAnswers['timeAvailable']; label: string }> = [
  { value: '30m', label: '30 minutes' },
  { value: '1h', label: '1 hour' },
  { value: '2h', label: '2 hours' },
  { value: '3-4h', label: '3–4 hours' },
  { value: 'full-day', label: 'Full day' },
];

const BUDGET_OPTIONS: Array<{ value: PlannerAnswers['budget']; label: string }> = [
  { value: 'free', label: 'Free' },
  { value: 'under-500', label: 'Under 500 PKR' },
  { value: '500-1000', label: '500–1,000 PKR' },
  { value: '1000-3000', label: '1,000–3,000 PKR' },
  { value: 'flexible', label: 'Flexible' },
];

const ENERGY_OPTIONS: EnergyLevel[] = ['Relaxed', 'Moderate', 'Active', 'Very energetic'];

const COMPANY_OPTIONS: PlannerAnswers['company'][] = [
  'Alone',
  'Friends',
  'Looking to meet new people',
  'Open to anything',
];

const ENV_OPTIONS: PlannerAnswers['environment'][] = ['Indoor', 'Outdoor', 'Either'];

export function ImFreePage({ onOpenActivity }: { onOpenActivity: (a: Activity) => void }) {
  const navigate = useNavigate();
  const { user, activities, savedIds, handleToggleSave, handleRequestJoin } = useOutsy();

  const [answers, setAnswers] = useState<PlannerAnswers>({
    timeAvailable: '2h',
    budget: 'under-500',
    energyLevel: 'Moderate',
    company: 'Looking to meet new people',
    environment: 'Outdoor',
    interests: user?.interests?.length ? user.interests : ['Sports', 'Social activities'],
    city: user?.city ?? 'Lahore',
  });

  const [hasGenerated, setHasGenerated] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const results = useMemo(() => recommendActivities(answers, activities), [answers, activities]);
  const current = results[activeIndex % Math.max(1, results.length)];

  const toggleInterest = (tag: InterestTag) => {
    setAnswers((prev) => ({
      ...prev,
      interests: prev.interests.includes(tag)
        ? prev.interests.filter((t) => t !== tag)
        : [...prev.interests, tag],
    }));
    setActiveIndex(0);
    setActionFeedback(null);
  };

  const handleUseGeolocation = () => {
    if (!navigator.geolocation) {
      setGeoMessage('Location is unavailable in this browser. Pick your city manually.');
      return;
    }
    setGeoMessage('Checking your coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        let detected = answers.city;
        if (latitude > 31 && latitude < 32 && longitude > 73 && longitude < 75) detected = 'Lahore';
        else if (latitude > 24 && latitude < 25.5 && longitude > 66 && longitude < 68) detected = 'Karachi';
        else if (latitude > 33 && latitude < 34 && longitude > 72 && longitude < 74) detected = 'Islamabad';
        else if (latitude > 51 && latitude < 52 && longitude > -1 && longitude < 1) detected = 'London';

        setAnswers((prev) => ({ ...prev, city: detected, usedGeolocation: true }));
        setGeoMessage(
          `Location confirmed (${latitude.toFixed(2)}, ${longitude.toFixed(2)}). Matched to ${detected}.`
        );
      },
      () => {
        setGeoMessage('Permission declined. Choose your city below.');
      }
    );
  };

  const handleTryThis = async () => {
    if (!current) return;
    if (!user) {
      onOpenActivity(current.activity);
      return;
    }
    const res = await handleRequestJoin(current.activity, 'Matched via Outsy I\'m Free');
    if (res.ok) {
      setActionFeedback(
        current.activity.isDemoSample
          ? 'Added to your schedule (Demo Sample).'
          : 'Join request sent to the host!'
      );
    } else {
      onOpenActivity(current.activity);
    }
  };

  return (
    <div className="space-y-8">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-[#3F6212] mb-1">
          Personalized Free-Time Engine
        </p>
        <h1 className="font-display text-3xl font-bold text-[#0B132B] tracking-tight">
          I'm Free — What should I do?
        </h1>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          Tell Outsy your time window, budget, energy, and mood. Our scoring engine matches you
          with real activities and clear reasons why each fits right now.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: 7-Question Interactive Form */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          {/* 1. Time */}
          <div>
            <label className="text-sm font-semibold text-[#0B132B] block mb-2.5">
              1. How much time do you have?
            </label>
            <div className="flex flex-wrap gap-2">
              {TIME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setAnswers((p) => ({ ...p, timeAvailable: opt.value }));
                    setActiveIndex(0);
                    setHasGenerated(true);
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    answers.timeAvailable === opt.value
                      ? 'bg-[#0B132B] text-[#A3E635] border-[#0B132B]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Budget */}
          <div>
            <label className="text-sm font-semibold text-[#0B132B] block mb-2.5">
              2. What is your budget?
            </label>
            <div className="flex flex-wrap gap-2">
              {BUDGET_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setAnswers((p) => ({ ...p, budget: opt.value }));
                    setActiveIndex(0);
                    setHasGenerated(true);
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    answers.budget === opt.value
                      ? 'bg-[#0B132B] text-[#A3E635] border-[#0B132B]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Energy */}
          <div>
            <label className="text-sm font-semibold text-[#0B132B] block mb-2.5">
              3. What is your energy level?
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ENERGY_OPTIONS.map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => {
                    setAnswers((p) => ({ ...p, energyLevel: level }));
                    setActiveIndex(0);
                    setHasGenerated(true);
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    answers.energyLevel === level
                      ? 'bg-[#0B132B] text-[#A3E635] border-[#0B132B]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Company */}
          <div>
            <label className="text-sm font-semibold text-[#0B132B] block mb-2.5">
              4. Who are you with?
            </label>
            <div className="flex flex-wrap gap-2">
              {COMPANY_OPTIONS.map((comp) => (
                <button
                  key={comp}
                  type="button"
                  onClick={() => {
                    setAnswers((p) => ({ ...p, company: comp }));
                    setActiveIndex(0);
                    setHasGenerated(true);
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    answers.company === comp
                      ? 'bg-[#0B132B] text-[#A3E635] border-[#0B132B]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {comp}
                </button>
              ))}
            </div>
          </div>

          {/* 5. Environment */}
          <div>
            <label className="text-sm font-semibold text-[#0B132B] block mb-2.5">
              5. What environment do you prefer?
            </label>
            <div className="grid grid-cols-3 gap-2">
              {ENV_OPTIONS.map((env) => (
                <button
                  key={env}
                  type="button"
                  onClick={() => {
                    setAnswers((p) => ({ ...p, environment: env }));
                    setActiveIndex(0);
                    setHasGenerated(true);
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    answers.environment === env
                      ? 'bg-[#0B132B] text-[#A3E635] border-[#0B132B]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {env}
                </button>
              ))}
            </div>
          </div>

          {/* 6. Interests */}
          <div>
            <label className="text-sm font-semibold text-[#0B132B] block mb-2.5">
              6. What are your interests? (Select one or more)
            </label>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((tag) => {
                const selected = answers.interests.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleInterest(tag)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                      selected
                        ? 'bg-[#A3E635] text-[#0B132B] border-[#84CC16] font-semibold'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 7. Location */}
          <div className="space-y-2.5">
            <label className="text-sm font-semibold text-[#0B132B] block">
              7. What is your location?
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={GLOBAL_CITIES.includes(answers.city) ? answers.city : 'Custom'}
                onChange={(e) => {
                  if (e.target.value !== 'Custom') {
                    setAnswers((p) => ({ ...p, city: e.target.value }));
                  }
                }}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {GLOBAL_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="Custom">Custom city...</option>
              </select>
              <input
                type="text"
                value={answers.city}
                onChange={(e) => setAnswers((p) => ({ ...p, city: e.target.value }))}
                placeholder="Type any city"
                className="flex-1 min-w-[140px] px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
              <Button type="button" variant="secondary" size="sm" onClick={handleUseGeolocation}>
                <MapPin className="w-3.5 h-3.5" />
                Use Location
              </Button>
            </div>
            {geoMessage && <p className="text-xs text-slate-500">{geoMessage}</p>}
          </div>

          <div className="pt-2">
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => {
                setHasGenerated(true);
                setActiveIndex(0);
                setActionFeedback(null);
              }}
            >
              <Sparkles className="w-4 h-4" />
              Find Best Match ({results.length} options ranked)
            </Button>
          </div>
        </section>

        {/* Right: Personalized Recommendation Result */}
        <section className="lg:col-span-6 space-y-5">
          {hasGenerated && current ? (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="aspect-[16/10] bg-slate-100 relative">
                <ResilientImage
                  src={current.activity.imageUrl}
                  alt={current.activity.title}
                  fallbackTitle={current.activity.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    Suggestion {(activeIndex % results.length) + 1} of {results.length} ·{' '}
                    <span className={current.activity.isDemoSample ? 'font-medium text-slate-600' : 'font-semibold text-[#3F6212]'}>
                      {current.activity.isDemoSample ? 'Demo Sample' : 'Community Live'}
                    </span>
                  </span>
                  <span className="font-mono text-[#0B132B] tabular-nums">
                    {current.activity.city}
                  </span>
                </div>

                <h2 className="font-display text-2xl font-bold text-[#0B132B] leading-snug">
                  {current.activity.title}
                </h2>

                <p className="text-sm text-slate-700 leading-relaxed">
                  {current.activity.description}
                </p>

                {/* Why it matches box (clean hairline, no thick left stripe) */}
                <div className="p-4 rounded-lg bg-[#F7FEE7] border border-lime-200">
                  <p className="text-xs font-semibold text-[#3F6212] mb-1">Why this matches you</p>
                  <p className="text-sm text-[#0B132B] leading-relaxed">{current.whyItMatches}</p>
                </div>

                {/* Spec Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 py-3 border-y border-slate-100 text-xs tabular-nums">
                  <div>
                    <span className="text-slate-500 block">Estimated Duration</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#0B132B] mt-0.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {current.activity.durationMinutes} mins
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Estimated Cost</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#0B132B] mt-0.5">
                      <Wallet className="w-3.5 h-3.5 text-slate-400" />
                      {current.activity.budgetLabel}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Energy Level</span>
                    <span className="font-semibold text-[#0B132B] mt-0.5 block">
                      {current.activity.energyLevel}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Setting</span>
                    <span className="font-semibold text-[#0B132B] mt-0.5 block">
                      {current.activity.environment}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Social Mode</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#0B132B] mt-0.5">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {current.activity.socialMode}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Category</span>
                    <span className="font-semibold text-[#0B132B] mt-0.5 block">
                      {current.activity.categoryName}
                    </span>
                  </div>
                </div>

                {actionFeedback && (
                  <p className="text-xs font-medium text-[#3F6212] bg-[#F7FEE7] px-3 py-2 rounded-lg border border-lime-200">
                    {actionFeedback}
                  </p>
                )}

                {/* All 5 requested buttons */}
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Button variant="primary" onClick={handleTryThis}>
                    Try this
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      if (!user) {
                        navigate('/auth');
                        return;
                      }
                      handleToggleSave(current.activity.id);
                    }}
                  >
                    <Bookmark
                      className={`w-4 h-4 ${
                        savedIds.includes(current.activity.id) ? 'fill-current' : ''
                      }`}
                    />
                    {savedIds.includes(current.activity.id) ? 'Saved' : 'Save'}
                  </Button>
                  <Button
                    variant="navy"
                    onClick={() =>
                      navigate(`/discover?category=${encodeURIComponent(current.activity.categorySlug)}&liveOnly=1`)
                    }
                  >
                    <Users className="w-4 h-4" />
                    Find people
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setActiveIndex((i) => (i + 1) % results.length);
                      setActionFeedback(null);
                    }}
                  >
                    <RefreshCw className="w-4 h-4" />
                    Another suggestion
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() =>
                      navigate(`/discover?group=${encodeURIComponent(current.activity.parentGroup)}`)
                    }
                  >
                    <Compass className="w-4 h-4" />
                    Explore similar activities
                  </Button>
                </div>
              </div>
            </div>
          ) : null}

          {/* Runner-up Ranked Matches */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="font-display text-sm font-semibold text-[#0B132B] mb-3">
              Next Closest Matches
            </h3>
            <div className="divide-y divide-slate-100">
              {results.slice(1, 5).map((item, idx) => (
                <button
                  key={item.activity.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx + 1);
                    setActionFeedback(null);
                  }}
                  className="w-full py-2.5 text-left flex items-center justify-between gap-3 hover:bg-slate-50 px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#0B132B] truncate">
                      {item.activity.title}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {item.activity.categoryName} · {item.activity.durationMinutes}m · {item.activity.budgetLabel} · {item.activity.city}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#3F6212] shrink-0">View</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
