import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { CATEGORIES, CATEGORY_GROUPS, GLOBAL_CITIES } from '../data/catalog';
import { useOutsy } from '../context/OutsyContext';
import { Activity, EnvironmentType, ParentCategoryGroup, SkillLevel } from '../types/outsy';
import { ActivityCard } from '../components/ActivityCard';
import { Button, EmptyState, SkeletonCard } from '../components/ui/Primitives';

export function DiscoverPage({
  onOpenActivity,
  onOpenUser,
}: {
  onOpenActivity: (a: Activity) => void;
  onOpenUser: (username: string) => void;
}) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, loading, activities, savedIds, joinRequests, selectedCity, handleToggleSave } =
    useOutsy();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [group, setGroup] = useState<ParentCategoryGroup | 'All'>(
    (searchParams.get('group') as ParentCategoryGroup) || 'All'
  );
  const [categorySlug, setCategorySlug] = useState(searchParams.get('category') ?? 'all');
  const [city, setCity] = useState(selectedCity);
  const [dateFilter, setDateFilter] = useState('');
  const [budgetFilter, setBudgetFilter] = useState<'all' | 'free' | 'under-500' | 'under-1000'>('all');
  const [skillFilter, setSkillFilter] = useState<SkillLevel | 'All'>('All');
  const [envFilter, setEnvFilter] = useState<EnvironmentType | 'All'>('All');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'live' | 'demo'>(
    searchParams.get('liveOnly') === '1' ? 'live' : 'all'
  );
  const [sortBy, setSortBy] = useState<'soonest' | 'newest' | 'budget' | 'spots'>('soonest');

  useEffect(() => {
    setCity(selectedCity);
  }, [selectedCity]);

  const availableCategories = useMemo(() => {
    if (group === 'All') return CATEGORIES;
    return CATEGORIES.filter((c) => c.parentGroup === group);
  }, [group]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = activities.filter((act) => {
      if (act.status === 'cancelled') return false;
      if (sourceFilter === 'live' && act.isDemoSample) return false;
      if (sourceFilter === 'demo' && !act.isDemoSample) return false;

      if (group !== 'All' && act.parentGroup !== group) return false;
      if (categorySlug !== 'all' && act.categorySlug !== categorySlug) return false;
      if (city !== 'All Cities' && act.city.toLowerCase() !== city.toLowerCase()) return false;
      if (dateFilter && act.date !== dateFilter) return false;
      if (budgetFilter === 'free' && act.estimatedBudgetPkr > 0) return false;
      if (budgetFilter === 'under-500' && act.estimatedBudgetPkr > 500) return false;
      if (budgetFilter === 'under-1000' && act.estimatedBudgetPkr > 1000) return false;
      if (skillFilter !== 'All' && act.skillLevel !== skillFilter) return false;
      if (envFilter !== 'All' && act.environment !== envFilter) return false;

      if (q) {
        const hay = `${act.title} ${act.description} ${act.categoryName} ${act.city} ${act.venue}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'soonest') return a.date.localeCompare(b.date);
      if (sortBy === 'newest') return b.createdAt.localeCompare(a.createdAt);
      if (sortBy === 'budget') return a.estimatedBudgetPkr - b.estimatedBudgetPkr;
      const spotsA = a.maxParticipants - a.participants.length;
      const spotsB = b.maxParticipants - b.participants.length;
      return spotsB - spotsA;
    });
  }, [
    activities,
    budgetFilter,
    categorySlug,
    city,
    dateFilter,
    envFilter,
    group,
    query,
    skillFilter,
    sourceFilter,
    sortBy,
  ]);

  const resetFilters = () => {
    setQuery('');
    setGroup('All');
    setCategorySlug('all');
    setCity('All Cities');
    setDateFilter('');
    setBudgetFilter('all');
    setSkillFilter('All');
    setEnvFilter('All');
    setSourceFilter('all');
    setSearchParams({});
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0B132B] tracking-tight">
            Discover Activities
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Browse genuine live community meetups and demo activity ideas across 27 categories.
          </p>
        </div>
        <Button variant="primary" onClick={() => navigate('/create')}>
          Publish Activity
        </Button>
      </div>

      {/* Category Group Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(['All', ...CATEGORY_GROUPS] as const).map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => {
              setGroup(g);
              setCategorySlug('all');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              group === g
                ? 'bg-[#0B132B] text-[#A3E635]'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {g === 'All' ? 'All Categories' : g}
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, venue, city, or sport..."
              className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B132B]"
            />
          </div>

          <select
            aria-label="Subcategory"
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            className="text-sm px-3 py-2 border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">All Subcategories</option>
            {availableCategories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="text-sm px-3 py-2 border border-slate-200 rounded-lg bg-white"
          >
            <option value="All Cities">All Cities</option>
            {GLOBAL_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1">
          <input
            type="date"
            aria-label="Date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
          />

          <select
            aria-label="Budget"
            value={budgetFilter}
            onChange={(e) => setBudgetFilter(e.target.value as typeof budgetFilter)}
            className="text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">Any Budget</option>
            <option value="free">Free Only</option>
            <option value="under-500">Up to 500 PKR</option>
            <option value="under-1000">Up to 1,000 PKR</option>
          </select>

          <select
            aria-label="Skill level"
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value as typeof skillFilter)}
            className="text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
          >
            <option value="All">Any Skill Level</option>
            <option value="All Levels">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <select
            aria-label="Environment"
            value={envFilter}
            onChange={(e) => setEnvFilter(e.target.value as typeof envFilter)}
            className="text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
          >
            <option value="All">Indoor & Outdoor</option>
            <option value="Outdoor">Outdoor</option>
            <option value="Indoor">Indoor</option>
          </select>

          <select
            aria-label="Listing source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as typeof sourceFilter)}
            className="text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
          >
            <option value="all">Live + Demo Samples</option>
            <option value="live">Community Live Only</option>
            <option value="demo">Demo Samples Only</option>
          </select>

          <select
            aria-label="Sort by"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
          >
            <option value="soonest">Sort: Soonest Date</option>
            <option value="newest">Sort: Recently Added</option>
            <option value="budget">Sort: Lowest Budget</option>
            <option value="spots">Sort: Most Spots Open</option>
          </select>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Showing {filtered.length} {filtered.length === 1 ? 'activity' : 'activities'}
          </span>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-slate-600 hover:text-[#0B132B] font-medium cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No activities match those filters"
          description={
            sourceFilter === 'live'
              ? 'There are no live user-hosted activities matching your filters yet. Host the first one or switch back to include Demo Samples.'
              : 'Try broadening your city, budget, or category filters—or host an activity yourself.'
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="secondary" onClick={resetFilters}>
                Clear Filters
              </Button>
              <Button variant="primary" onClick={() => navigate('/create')}>
                Host an Activity
              </Button>
            </div>
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((act) => {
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
          })}
        </div>
      )}
    </div>
  );
}
