import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Upload } from 'lucide-react';
import { CATEGORIES, GENERATED_IMAGES, GLOBAL_CITIES, getImageForGroup } from '../data/catalog';
import { useOutsy } from '../context/OutsyContext';
import { uploadMediaFile } from '../lib/dataService';
import { EnergyLevel, EnvironmentType, InterestTag, SkillLevel } from '../types/outsy';
import { Button, ResilientImage } from '../components/ui/Primitives';

export function CreateActivityPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const { user, activities, handleSaveActivityForm } = useOutsy();

  const existing = editId ? activities.find((a) => a.id === editId && a.hostId === user?.id) : undefined;

  const [title, setTitle] = useState('');
  const [categorySlug, setCategorySlug] = useState('cricket');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('2026-12-20');
  const [time, setTime] = useState('17:00');
  const [durationMinutes, setDurationMinutes] = useState(120);
  const [city, setCity] = useState(user?.city ?? 'Lahore');
  const [venue, setVenue] = useState('');
  const [maxParticipants, setMaxParticipants] = useState(8);
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('All Levels');
  const [estimatedBudgetPkr, setEstimatedBudgetPkr] = useState(0);
  const [environment, setEnvironment] = useState<EnvironmentType>('Outdoor');
  const [energyLevel, setEnergyLevel] = useState<EnergyLevel>('Moderate');
  const [imageUrl, setImageUrl] = useState(GENERATED_IMAGES.sports);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (existing) {
      setTitle(existing.title);
      setCategorySlug(existing.categorySlug);
      setDescription(existing.description);
      setDate(existing.date);
      setTime(existing.time);
      setDurationMinutes(existing.durationMinutes);
      setCity(existing.city);
      setVenue(existing.venue);
      setMaxParticipants(existing.maxParticipants);
      setSkillLevel(existing.skillLevel);
      setEstimatedBudgetPkr(existing.estimatedBudgetPkr);
      setEnvironment(existing.environment);
      setEnergyLevel(existing.energyLevel);
      setImageUrl(existing.imageUrl);
    }
  }, [existing]);

  const selectedCategory = CATEGORIES.find((c) => c.slug === categorySlug) ?? CATEGORIES[0];

  const handleCategoryChange = (slug: string) => {
    setCategorySlug(slug);
    const cat = CATEGORIES.find((c) => c.slug === slug);
    if (cat && !existing) {
      setImageUrl(getImageForGroup(cat.parentGroup, cat.slug));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const url = await uploadMediaFile(file, 'activities');
      setImageUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const formatBudgetLabel = (pkr: number): string => {
    if (pkr <= 0) return 'Free';
    if (pkr < 500) return `${pkr} PKR`;
    return `${pkr.toLocaleString()} PKR`;
  };

  const inferInterests = (): InterestTag[] => {
    switch (selectedCategory.parentGroup) {
      case 'Sports & Fitness':
        return ['Sports', 'Fitness'];
      case 'Social':
        return ['Social activities', 'Food', 'Entertainment'];
      case 'Creative':
        return ['Creativity', 'Exploration'];
      case 'Learning & Exploration':
        return ['Learning', 'Exploration'];
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth');
      return;
    }
    if (title.trim().length < 3 || !venue.trim() || !city.trim() || !description.trim()) {
      setError('Please fill out title, description, city, and venue.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await handleSaveActivityForm({
        id: existing?.id,
        hostId: user.id,
        hostName: user.name,
        hostUsername: user.username,
        hostAvatarUrl: user.avatarUrl,
        title: title.trim(),
        categorySlug: selectedCategory.slug,
        categoryName: selectedCategory.name,
        parentGroup: selectedCategory.parentGroup,
        description: description.trim(),
        date,
        time,
        durationMinutes: Number(durationMinutes),
        city: city.trim(),
        venue: venue.trim(),
        maxParticipants: Number(maxParticipants),
        skillLevel,
        estimatedBudgetPkr: Number(estimatedBudgetPkr),
        budgetLabel: formatBudgetLabel(Number(estimatedBudgetPkr)),
        environment,
        energyLevel,
        socialMode: 'Meet new people',
        interestTags: inferInterests(),
        imageUrl,
        status: existing?.status ?? 'upcoming',
      });
      navigate('/discover?liveOnly=1');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish activity.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#0B132B] tracking-tight">
          {existing ? 'Edit Activity' : 'Create Activity'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Publish a real-world meetup. Once live, others can discover it, request to join, and
          connect.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
      >
        {error && (
          <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-4 py-2.5">
            {error}
          </p>
        )}

        <div className="grid sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-[#0B132B] block mb-1.5">
              Activity Title *
            </label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Sunday Morning Badminton & Chai"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B132B]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#0B132B] block mb-1.5">Category *</label>
            <select
              value={categorySlug}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name} ({c.parentGroup})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#0B132B] block mb-1.5">
              Indoor or Outdoor *
            </label>
            <select
              value={environment}
              onChange={(e) => setEnvironment(e.target.value as EnvironmentType)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="Outdoor">Outdoor</option>
              <option value="Indoor">Indoor</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-[#0B132B] block mb-1.5">
              Description *
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Share what participants should expect, what to bring, and meeting point notes..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B132B]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#0B132B] block mb-1.5">Date *</label>
            <input
              required
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#0B132B] block mb-1.5">Time *</label>
            <input
              required
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#0B132B] block mb-1.5">City *</label>
            <input
              required
              list="outsy-cities"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Lahore"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
            />
            <datalist id="outsy-cities">
              {GLOBAL_CITIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#0B132B] block mb-1.5">Venue *</label>
            <input
              required
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g., Model Town Park Gate 2"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#0B132B] block mb-1.5">
              Maximum Participants *
            </label>
            <input
              required
              type="number"
              min={2}
              max={100}
              value={maxParticipants}
              onChange={(e) => setMaxParticipants(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg tabular-nums"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#0B132B] block mb-1.5">
              Estimated Budget (PKR / local)
            </label>
            <input
              type="number"
              min={0}
              step={50}
              value={estimatedBudgetPkr}
              onChange={(e) => setEstimatedBudgetPkr(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg tabular-nums"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#0B132B] block mb-1.5">Skill Level</label>
            <select
              value={skillLevel}
              onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="All Levels">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#0B132B] block mb-1.5">
              Duration (minutes) & Energy
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={30}
                step={15}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg tabular-nums"
              />
              <select
                value={energyLevel}
                onChange={(e) => setEnergyLevel(e.target.value as EnergyLevel)}
                className="px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="Relaxed">Relaxed</option>
                <option value="Moderate">Moderate</option>
                <option value="Active">Active</option>
                <option value="Very energetic">Very energetic</option>
              </select>
            </div>
          </div>

          {/* Activity Image Upload + Preview */}
          <div className="sm:col-span-2 space-y-3">
            <label className="text-xs font-semibold text-[#0B132B] block">Activity Image</label>
            <div className="grid sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-5 aspect-[4/3] rounded-lg overflow-hidden border border-slate-200">
                <ResilientImage
                  src={imageUrl}
                  alt="Activity cover preview"
                  fallbackTitle={title || 'Activity Cover'}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:col-span-7 space-y-2.5">
                <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#F8F9FA] border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'Uploading...' : 'Upload Custom Image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                <p className="text-xs text-slate-500">
                  Or pick a category photo below (max 2 MB for uploads):
                </p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(GENERATED_IMAGES).map(([key, src]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setImageUrl(src)}
                      className={`px-2.5 py-1 text-xs rounded border capitalize cursor-pointer ${
                        imageUrl === src
                          ? 'bg-[#0B132B] text-[#A3E635] border-[#0B132B]'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {key}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="lg" disabled={submitting || uploading}>
            {submitting ? 'Publishing...' : existing ? 'Save Changes' : 'Publish Live Activity'}
          </Button>
        </div>
      </form>
    </div>
  );
}
