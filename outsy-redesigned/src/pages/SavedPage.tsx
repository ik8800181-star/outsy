import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOutsy } from '../context/OutsyContext';
import { Activity } from '../types/outsy';
import { ActivityCard } from '../components/ActivityCard';
import { Button, EmptyState } from '../components/ui/Primitives';

export function SavedPage({
  onOpenActivity,
  onOpenUser,
}: {
  onOpenActivity: (a: Activity) => void;
  onOpenUser: (username: string) => void;
}) {
  const navigate = useNavigate();
  const { user, activities, savedIds, joinRequests, handleToggleSave } = useOutsy();

  const savedActivities = useMemo(
    () => activities.filter((a) => savedIds.includes(a.id)),
    [activities, savedIds]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0B132B] tracking-tight">
            Saved Activities
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Bookmark ideas and local meetups to revisit whenever you have free time.
          </p>
        </div>
        <Button variant="secondary" onClick={() => navigate('/discover')}>
          Explore More
        </Button>
      </div>

      {savedActivities.length === 0 ? (
        <EmptyState
          title="No saved activities yet"
          description="Tap the bookmark button on any activity in Discover or I'm Free to keep a personal shortlist here."
          action={
            <Button variant="primary" onClick={() => navigate('/im-free')}>
              Find Activities in I'm Free
            </Button>
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {savedActivities.map((act) => {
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
                isSaved={true}
                isJoined={isJoined}
                isPending={isPending}
                onOpen={onOpenActivity}
                onToggleSave={(id) => handleToggleSave(id)}
                onOpenHost={onOpenUser}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
