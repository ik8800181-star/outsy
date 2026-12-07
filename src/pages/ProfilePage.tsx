import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, LogOut, MapPin, Shield, Upload } from 'lucide-react';
import { GLOBAL_CITIES, INTEREST_OPTIONS } from '../data/catalog';
import { useOutsy } from '../context/OutsyContext';
import { requestPasswordReset, uploadMediaFile } from '../lib/dataService';
import { Activity, InterestTag } from '../types/outsy';
import { Avatar, Button } from '../components/ui/Primitives';

export function ProfilePage({ onOpenActivity }: { onOpenActivity: (a: Activity) => void }) {
  const navigate = useNavigate();
  const { user, authMode, activities, savedIds, handleUpdateProfile, handleLogout } = useOutsy();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [city, setCity] = useState('Lahore');
  const [bio, setBio] = useState('');
  const [interests, setInterests] = useState<InterestTag[]>([]);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [publicProfile, setPublicProfile] = useState(true);
  const [showCity, setShowCity] = useState(true);
  const [allowInvites, setAllowInvites] = useState(true);

  const [activeTab, setActiveTab] = useState<'hosted' | 'joined' | 'saved' | 'history' | 'settings'>(
    'hosted'
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setUsername(user.username);
      setCity(user.city);
      setBio(user.bio);
      setInterests(user.interests);
      setAvatarUrl(user.avatarUrl);
      setPublicProfile(user.privacyPublicProfile);
      setShowCity(user.privacyShowCity);
      setAllowInvites(user.privacyAllowInvites);
    }
  }, [user]);

  const hosted = useMemo(
    () => (user ? activities.filter((a) => a.hostId === user.id) : []),
    [activities, user]
  );
  const joined = useMemo(
    () =>
      user
        ? activities.filter(
            (a) => a.hostId !== user.id && a.participants.some((p) => p.userId === user.id)
          )
        : [],
    [activities, user]
  );
  const saved = useMemo(
    () => activities.filter((a) => savedIds.includes(a.id)),
    [activities, savedIds]
  );
  const history = useMemo(
    () =>
      [...hosted, ...joined].filter(
        (a) => a.status === 'completed' || a.status === 'cancelled'
      ),
    [hosted, joined]
  );

  if (!user) return null;

  const toggleInterest = (tag: InterestTag) => {
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadMediaFile(file, 'avatars');
      setAvatarUrl(url);
      await handleUpdateProfile({ ...user, avatarUrl: url });
      setStatusMsg('Profile picture updated.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const saveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleUpdateProfile({
      ...user,
      name: name.trim() || user.name,
      username: username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') || user.username,
      city: city.trim() || 'Lahore',
      bio: bio.trim(),
      interests,
      avatarUrl,
      privacyPublicProfile: publicProfile,
      privacyShowCity: showCity,
      privacyAllowInvites: allowInvites,
    });
    setEditing(false);
    setStatusMsg('Profile saved.');
  };

  const handleResetPassword = async () => {
    if (!user.email) return;
    const res = await requestPasswordReset(user.email);
    setStatusMsg(res.message);
  };

  const renderList = (list: Activity[], emptyLabel: string) =>
    list.length === 0 ? (
      <p className="text-sm text-slate-500 py-6 text-center">{emptyLabel}</p>
    ) : (
      <div className="divide-y divide-slate-100">
        {list.map((act) => (
          <div
            key={act.id}
            onClick={() => onOpenActivity(act)}
            className="py-3 flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50 px-2 -mx-2 rounded-lg"
          >
            <div>
              <p className="text-sm font-semibold text-[#0B132B]">{act.title}</p>
              <p className="text-xs text-slate-500">
                {act.isDemoSample ? 'Demo Sample' : 'Community Live'} · {act.city} · {act.date}
              </p>
            </div>
            <span className="text-xs font-medium text-[#0B132B] shrink-0">View</span>
          </div>
        ))}
      </div>
    );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="relative">
              <Avatar name={user.name} src={avatarUrl || user.avatarUrl} size="lg" />
              <label
                title="Upload profile picture"
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#0B132B] text-[#A3E635] flex items-center justify-center cursor-pointer border-2 border-white"
              >
                <Upload className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold text-[#0B132B]">{user.name}</h1>
              <p className="text-xs text-slate-500">
                @{user.username}
                {user.email ? ` · ${user.email}` : ''}
              </p>
              <p className="inline-flex items-center gap-1 text-xs text-slate-600 mt-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {user.city}
              </p>
              {user.bio && (
                <p className="text-sm text-slate-700 mt-3 max-w-xl leading-relaxed">{user.bio}</p>
              )}
              {user.interests.length > 0 && (
                <p className="text-xs text-slate-500 mt-2">
                  Interests: <span className="text-[#0B132B]">{user.interests.join(' · ')}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" onClick={() => setEditing((v) => !v)}>
              {editing ? 'Cancel Edit' : 'Edit Profile'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                await handleLogout();
                navigate('/');
              }}
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </Button>
          </div>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-3 gap-4 pt-6 mt-6 border-t border-slate-100 tabular-nums">
          <div>
            <span className="text-xs text-slate-500 block">Hosted</span>
            <span className="font-display text-xl font-bold text-[#0B132B]">{hosted.length}</span>
          </div>
          <div>
            <span className="text-xs text-slate-500 block">Joined</span>
            <span className="font-display text-xl font-bold text-[#0B132B]">{joined.length}</span>
          </div>
          <div>
            <span className="text-xs text-slate-500 block">Saved</span>
            <span className="font-display text-xl font-bold text-[#0B132B]">{saved.length}</span>
          </div>
        </div>

        {statusMsg && (
          <p className="mt-4 text-xs text-[#3F6212] bg-[#F7FEE7] border border-lime-200 rounded-lg px-3 py-2">
            {statusMsg}
          </p>
        )}
      </section>

      {/* Edit Form */}
      {editing && (
        <form
          onSubmit={saveChanges}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <h2 className="font-display text-lg font-semibold text-[#0B132B]">Edit Profile</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1">City</label>
              <input
                list="profile-cities"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
              <datalist id="profile-cities">
                {GLOBAL_CITIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-slate-600 block mb-1">Short Bio</label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="What kinds of activities do you enjoy?"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-slate-600 block mb-2">Interests</label>
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((tag) => {
                  const selected = interests.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleInterest(tag)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                        selected
                          ? 'bg-[#A3E635] text-[#0B132B] border-[#84CC16]'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Changes
            </Button>
          </div>
        </form>
      )}

      {/* Profile Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'hosted', label: 'Hosted Activities' },
            { id: 'joined', label: 'Joined Activities' },
            { id: 'saved', label: 'Saved Activities' },
            { id: 'history', label: 'Activity History' },
            { id: 'settings', label: 'Account & Privacy' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === t.id
                ? 'bg-[#0B132B] text-[#A3E635]'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-6">
        {activeTab === 'hosted' &&
          renderList(hosted, 'You have not hosted any activities yet.')}
        {activeTab === 'joined' &&
          renderList(joined, 'You have not joined any activities yet.')}
        {activeTab === 'saved' &&
          renderList(saved, 'You have not saved any activities yet.')}
        {activeTab === 'history' &&
          renderList(history, 'Completed and cancelled activities will appear here.')}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div>
              <h3 className="font-display text-base font-semibold text-[#0B132B] flex items-center gap-2 mb-3">
                <Shield className="w-4 h-4" />
                Privacy Settings
              </h3>
              <div className="space-y-3 text-sm">
                <label className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 cursor-pointer">
                  <span>Allow other participants to view my public profile</span>
                  <input
                    type="checkbox"
                    checked={publicProfile}
                    onChange={(e) => {
                      setPublicProfile(e.target.checked);
                      handleUpdateProfile({ ...user, privacyPublicProfile: e.target.checked });
                    }}
                    className="w-4 h-4 accent-[#0B132B]"
                  />
                </label>
                <label className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 cursor-pointer">
                  <span>Show my city on my public profile</span>
                  <input
                    type="checkbox"
                    checked={showCity}
                    onChange={(e) => {
                      setShowCity(e.target.checked);
                      handleUpdateProfile({ ...user, privacyShowCity: e.target.checked });
                    }}
                    className="w-4 h-4 accent-[#0B132B]"
                  />
                </label>
                <label className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 cursor-pointer">
                  <span>Allow activity hosts to invite me to nearby sessions</span>
                  <input
                    type="checkbox"
                    checked={allowInvites}
                    onChange={(e) => {
                      setAllowInvites(e.target.checked);
                      handleUpdateProfile({ ...user, privacyAllowInvites: e.target.checked });
                    }}
                    className="w-4 h-4 accent-[#0B132B]"
                  />
                </label>
              </div>
            </div>

            <div className="pt-2 space-y-3">
              <h3 className="font-display text-base font-semibold text-[#0B132B]">
                Account & Backend Connection
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Active backend mode:{' '}
                <strong className="text-[#0B132B]">
                  {authMode === 'supabase'
                    ? 'Connected to Supabase PostgreSQL & Auth'
                    : 'Local Demo Mode (localStorage persistence)'}
                </strong>
                . Configure <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to switch to live cloud
                persistence.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={handleResetPassword}>
                  Send Password Reset Email
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={async () => {
                    await handleLogout();
                    navigate('/');
                  }}
                >
                  Sign Out
                </Button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
