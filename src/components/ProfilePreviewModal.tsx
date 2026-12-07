import { useEffect, useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { getProfileByUsername } from '../lib/dataService';
import { Activity, UserProfile } from '../types/outsy';
import { Avatar } from './ui/Primitives';

export function ProfilePreviewModal({
  username,
  activities,
  onClose,
  onSelectActivity,
}: {
  username: string | null;
  activities: Activity[];
  onClose: () => void;
  onSelectActivity?: (activity: Activity) => void;
}) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!username) {
      setProfile(null);
      return;
    }
    setLoading(true);
    getProfileByUsername(username)
      .then((res) => setProfile(res))
      .finally(() => setLoading(false));
  }, [username]);

  if (!username) return null;

  const hosted = profile ? activities.filter((a) => a.hostId === profile.id) : [];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B132B]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-4">
          <h2 className="font-display text-lg font-semibold text-[#0B132B]">Member Profile</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile preview"
            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0B132B] hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="py-8 text-sm text-slate-500 text-center">Loading profile...</div>
        ) : !profile ? (
          <div className="py-8 text-sm text-slate-500 text-center">Profile details are private or unavailable.</div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar name={profile.name} src={profile.avatarUrl} size="lg" />
              <div>
                <h3 className="font-display text-lg font-bold text-[#0B132B]">{profile.name}</h3>
                <p className="text-xs text-slate-500">@{profile.username}</p>
                {profile.privacyShowCity && (
                  <p className="inline-flex items-center gap-1 text-xs text-slate-600 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {profile.city}
                  </p>
                )}
              </div>
            </div>

            {profile.bio && <p className="text-sm text-slate-600 leading-relaxed">{profile.bio}</p>}

            {profile.interests.length > 0 && (
              <div>
                <p className="text-xs font-medium text-slate-500 mb-1">Interests</p>
                <p className="text-sm text-[#0B132B]">{profile.interests.join(' · ')}</p>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-medium text-slate-500 mb-2">
                Activities hosted ({hosted.length})
              </p>
              {hosted.length === 0 ? (
                <p className="text-xs text-slate-500">No activities hosted yet.</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {hosted.map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectActivity?.(act);
                      }}
                      className="w-full text-left p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <p className="text-sm font-medium text-[#0B132B]">{act.title}</p>
                      <p className="text-xs text-slate-500">
                        {act.isDemoSample ? 'Demo Sample' : 'Community Live'} · {act.city} · {act.date}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
