import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Palette, Search, Sparkles, Trophy, Users } from 'lucide-react';
import { CATEGORY_GROUPS, GENERATED_IMAGES } from '../data/catalog';
import { useOutsy } from '../context/OutsyContext';
import { recommendActivities } from '../lib/recommendationEngine';
import { Activity, ParentCategoryGroup } from '../types/outsy';
import { ActivityCard } from '../components/ActivityCard';
import { Button, EmptyState, ResilientImage, SkeletonCard } from '../components/ui/Primitives';

const GROUP_ICONS: Record<ParentCategoryGroup, typeof Trophy> = {
  'Sports & Fitness': Trophy,
  Social: Users,
  Creative: Palette,
  'Learning & Exploration': BookOpen,
};

const GROUP_DESCRIPTIONS: Record<ParentCategoryGroup, string> = {
  'Sports & Fitness': 'Cricket, badminton, running, cycling, hiking, yoga, and pickup games.',
  Social: 'Cafe meetups, board games, food exploration, and casual hangouts.',
  Creative: 'Photography walks, sketching, painting, music jams, and content.',
  'Learning & Exploration': 'Book clubs, coding jams, workshops, and city exploration.',
};

export function HomePage({
  onOpenActivity,
  onOpenUser,
}: {
  onOpenActivity: (a: Activity) => void;
  onOpenUser: (username: string) => void;
}) {
  const navigate = useNavigate();
  const { user, loading, activities, savedIds, joinRequests, selectedCity, handleToggleSave } =
    useOutsy();
  const [searchQuery, setSearchQuery] = useState('');

  const cityFiltered = useMemo(() => {
    if (selectedCity === 'All Cities') return activities;
    return activities.filter((a) => a.city.toLowerCase() === selectedCity.toLowerCase());
  }, [activities, selectedCity]);

  // Genuine user-created live activities ONLY (never mix demo samples into Live Activities)
  const liveActivities = useMemo(
    () => cityFiltered.filter((a) => !a.isDemoSample && a.status === 'upcoming'),
    [cityFiltered]
  );

  // Personalized recommendations via decoupled recommendationEngine
  const recommended = useMemo(() => {
    const base = recommendActivities(
      {
        timeAvailable: '2h',
        budget: '500-1000',
        energyLevel: 'Moderate',
        company: 'Looking to meet new people',
        environment: 'Either',
        interests: user?.interests?.length ? user.interests : ['Sports', 'Creativity', 'Exploration'],
        city: selectedCity === 'All Cities' ? user?.city ?? 'Lahore' : selectedCity,
      },
      activities
    );
    return base.slice(0, 3).map((r) => r.activity);
  }, [activities, selectedCity, user]);

  const featuredDemo = useMemo(
    () => cityFiltered.filter((a) => a.isDemoSample && a.status === 'upcoming').slice(0, 4),
    [cityFiltered]
  );

  const upcomingEvents = useMemo(
    () =>
      [...cityFiltered]
        .filter((a) => a.status === 'upcoming')
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 3),
    [cityFiltered]
  );

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/discover?q=${encodeURIComponent(q)}` : '/discover');
  };

  const renderCard = (act: Activity) => {
    const isJoined = Boolean(user && act.participants.some((p) => p.userId === user.id));
    const isPending = Boolean(
      user &&
        joinRequests.some(
          (r) => r.activityId === act.id && r.requesterId === user.id && r.status === 'pending'
        )
    );
    return (
      <ActivityCard
        key={act.id}
        activity={act}
        isSaved={savedIds.includes(act.id)}
        isJoined={isJoined}
        isPending={isPending}
        onOpen={onOpenActivity}
        onToggleSave={(id) => {
          if (!user) {
            navigate('/auth');
            return;
          }
          handleToggleSave(id);
        }}
        onOpenHost={onOpenUser}
      />
    );
  };

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="relative rounded-3xl overflow-hidden min-h-[460px] lg:min-h-[520px] flex items-end isolate shadow-[0_30px_60px_-30px_rgba(11,19,43,0.55)]">
        <ResilientImage
          src={GENERATED_IMAGES.hero}
          alt="Friends playing badminton and sharing coffee outdoors in a sunlit park"
          fallbackTitle="Outsy Community"
          className="absolute inset-0 w-full h-full object-cover -z-20"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#060B19] via-[#0B132B]/70 to-[#0B132B]/10 lg:bg-gradient-to-r lg:from-[#060B19] lg:via-[#0B132B]/75 lg:to-transparent" />
        <div className="p-6 sm:p-10 lg:p-14 max-w-2xl text-white">
          <p className="inline-flex items-center gap-2 glass rounded-full px-3.5 py-1.5 text-xs font-medium mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#A3E635]" />
            Real-world free-time discovery
          </p>
          <h1
            className="font-display font-extrabold tracking-tight leading-[1.02] mb-4"
            style={{ fontSize: 'clamp(2.6rem, 6vw, 4.6rem)', textWrap: 'balance' }}
          >
            Make your free time count.
          </h1>
          <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl mb-7">
            Got an open afternoon? Find something to do that fits your time and budget, and meet
            people nearby.
          </p>

          <div className="flex flex-wrap items-center gap-3 mb-6">
            <Button size="lg" variant="primary" onClick={() => navigate('/im-free')}>
              <Sparkles className="w-4 h-4" />
              I'm Free Now
            </Button>
            <Button
              size="lg"
              variant="ghost"
              className="glass text-white hover:text-white hover:bg-white/25"
              onClick={() => navigate('/create')}
            >
              Host an Activity
            </Button>
          </div>

          <form onSubmit={handleHeroSearch} className="flex items-center gap-2 max-w-lg glass rounded-2xl p-1.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search cricket, board games, photography..."
                className="w-full pl-10 pr-3 py-2.5 text-sm bg-transparent text-white placeholder:text-slate-300 focus:outline-none"
              />
            </div>
            <Button type="submit" variant="primary">
              Search
            </Button>
          </form>
        </div>
      </section>

      {/* Clean 4-column Platform Anchor Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        {[
          { label: 'Activity Pillars', value: '04', detail: 'Sports, Social, Creative, Learning' },
          { label: 'Curated Categories', value: '27', detail: 'From cricket to coding jams' },
          {
            label: 'Live Community Events',
            value: String(activities.filter((a) => !a.isDemoSample && a.status === 'upcoming').length).padStart(2, '0'),
            detail: 'Published by real hosts',
          },
          {
            label: 'Demo Templates',
            value: String(activities.filter((a) => a.isDemoSample).length).padStart(2, '0'),
            detail: 'Clearly labeled sample ideas',
          },
        ].map((stat) => (
          <div key={stat.label} className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 card-lift">
            <p className="text-xs text-slate-500 mb-1">{stat.label}</p>
            <p className="font-display text-3xl font-extrabold text-[#0B132B]">{stat.value}</p>
            <p className="text-xs text-slate-600 mt-1">{stat.detail}</p>
          </div>
        ))}
      </section>

      {/* Nearby Live Activities (Strictly genuine user-created events) */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0B132B]">
              Nearby Live Activities
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Genuine user-organized meetups open for participants
              {selectedCity !== 'All Cities' ? ` in ${selectedCity}` : ''}.
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/create')}>
            Publish Activity <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : liveActivities.length === 0 ? (
          <EmptyState
            title="No live community events yet in this view"
            description="Sample activities below are demo ideas. Publish your own activity to launch a live meetup that neighbors can join."
            action={
              <Button variant="primary" onClick={() => navigate('/create')}>
                Create First Live Activity
              </Button>
            }
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {liveActivities.map(renderCard)}
          </div>
        )}
      </section>

      {/* Recommended for You */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0B132B]">
              Recommended for You
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Matched to your interests and typical 2-hour free windows. Adjust anytime in I'm Free.
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/im-free')}>
            Personalize <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {recommended.map(renderCard)}
        </div>
      </section>

      {/* Popular Categories */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0B132B]">Popular Categories</h2>
          <p className="text-sm text-slate-600 mt-1">
            Explore activities across four everyday dimensions.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CATEGORY_GROUPS.map((group) => {
            const Icon = GROUP_ICONS[group];
            return (
              <button
                key={group}
                type="button"
                onClick={() => navigate(`/discover?group=${encodeURIComponent(group)}`)}
                className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#0B132B] transition-colors cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#EEF1F5] text-[#0B132B] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#0B132B] mb-1.5">
                    {group}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {GROUP_DESCRIPTIONS[group]}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B132B] mt-4">
                  Explore <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Trending & Featured Demo Experiences */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0B132B]">
              Trending & Featured Ideas
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Curated demo templates showing what you can join or host on Outsy.
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/discover')}>
            Browse All <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredDemo.map(renderCard)}
        </div>
      </section>

      {/* Upcoming Schedule Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B132B]">Upcoming on the Calendar</h2>
            <p className="text-xs text-slate-500">Earliest scheduled sessions in your selected city view.</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/discover')}>
            Full Calendar
          </Button>
        </div>
        <div className="divide-y divide-slate-100">
          {upcomingEvents.map((ev) => (
            <div
              key={ev.id}
              onClick={() => onOpenActivity(ev)}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer hover:bg-slate-50 px-2 -mx-2 rounded-lg transition-colors"
            >
              <div>
                <p className="text-sm font-semibold text-[#0B132B]">{ev.title}</p>
                <p className="text-xs text-slate-500">
                  {ev.isDemoSample ? 'Demo Sample' : 'Community Live'} · {ev.categoryName} · {ev.venue}, {ev.city}
                </p>
              </div>
              <div className="text-xs font-mono text-slate-700 tabular-nums shrink-0">
                {ev.date} · {ev.time} · {ev.budgetLabel}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
