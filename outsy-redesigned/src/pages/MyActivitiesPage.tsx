import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOutsy } from '../context/OutsyContext';
import { Activity } from '../types/outsy';
import { Button, EmptyState } from '../components/ui/Primitives';

type DashboardTab =
  | 'upcoming'
  | 'joined'
  | 'hosted'
  | 'pending'
  | 'completed'
  | 'cancelled';

export function MyActivitiesPage({
  onOpenActivity,
  onOpenUser,
}: {
  onOpenActivity: (a: Activity) => void;
  onOpenUser: (username: string) => void;
}) {
  const navigate = useNavigate();
  const {
    user,
    activities,
    joinRequests,
    handleLeaveActivity,
    handleCancelActivity,
    handleRespondRequest,
  } = useOutsy();

  const [tab, setTab] = useState<DashboardTab>('upcoming');

  const today = new Date().toISOString().slice(0, 10);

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

  const pendingOutgoing = useMemo(
    () =>
      user
        ? joinRequests.filter((r) => r.requesterId === user.id && r.status === 'pending')
        : [],
    [joinRequests, user]
  );

  const pendingIncoming = useMemo(
    () =>
      user
        ? joinRequests.filter(
            (r) =>
              r.status === 'pending' &&
              hosted.some((h) => h.id === r.activityId)
          )
        : [],
    [hosted, joinRequests, user]
  );

  const myAll = useMemo(() => {
    const map = new Map<string, Activity>();
    [...hosted, ...joined].forEach((a) => map.set(a.id, a));
    return Array.from(map.values());
  }, [hosted, joined]);

  const upcoming = myAll.filter((a) => a.status === 'upcoming' && a.date >= today);
  const completed = myAll.filter(
    (a) => a.status === 'completed' || (a.status === 'upcoming' && a.date < today)
  );
  const cancelled = myAll.filter((a) => a.status === 'cancelled');

  const tabs: Array<{ id: DashboardTab; label: string; count: number }> = [
    { id: 'upcoming', label: 'Upcoming', count: upcoming.length },
    { id: 'joined', label: 'Joined', count: joined.length },
    { id: 'hosted', label: 'Hosted', count: hosted.length },
    { id: 'pending', label: 'Pending Requests', count: pendingOutgoing.length + pendingIncoming.length },
    { id: 'completed', label: 'Completed', count: completed.length },
    { id: 'cancelled', label: 'Cancelled', count: cancelled.length },
  ];

  const activeList =
    tab === 'upcoming'
      ? upcoming
      : tab === 'joined'
      ? joined
      : tab === 'hosted'
      ? hosted
      : tab === 'completed'
      ? completed
      : tab === 'cancelled'
      ? cancelled
      : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0B132B] tracking-tight">
            My Activities
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage activities you host, sessions you have joined, and incoming requests.
          </p>
        </div>
        <Button variant="primary" onClick={() => navigate('/create')}>
          Host New Activity
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
              tab === t.id
                ? 'bg-[#0B132B] text-[#A3E635]'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      {tab === 'pending' ? (
        <div className="space-y-6">
          {pendingIncoming.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#0B132B]">
                Incoming Requests for Your Activities
              </h2>
              <div className="divide-y divide-slate-100">
                {pendingIncoming.map((req) => {
                  const act = hosted.find((h) => h.id === req.activityId);
                  return (
                    <div
                      key={req.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#0B132B]">
                          <button
                            type="button"
                            onClick={() => onOpenUser(req.requesterUsername)}
                            className="hover:underline cursor-pointer"
                          >
                            {req.requesterName}
                          </button>{' '}
                          wants to join{' '}
                          <span className="font-semibold">{act?.title ?? 'Activity'}</span>
                        </p>
                        {req.message && (
                          <p className="text-xs text-slate-600 mt-0.5">"{req.message}"</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => handleRespondRequest(req.id, 'accepted')}
                        >
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleRespondRequest(req.id, 'rejected')}
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-[#0B132B]">
              Your Sent Join Requests
            </h2>
            {pendingOutgoing.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No pending join requests right now.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingOutgoing.map((req) => {
                  const act = activities.find((a) => a.id === req.activityId);
                  return (
                    <div key={req.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium text-[#0B132B]">
                          {act?.title ?? 'Activity'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {act?.city} · {act?.date} · Waiting for host approval
                        </p>
                      </div>
                      {act && (
                        <Button size="sm" variant="secondary" onClick={() => onOpenActivity(act)}>
                          View
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : activeList.length === 0 ? (
        <EmptyState
          title={`No ${tab} activities`}
          description="Discover nearby meetups, run I'm Free, or publish your own activity to start building your real-world schedule."
          action={
            <div className="flex justify-center gap-2">
              <Button variant="secondary" onClick={() => navigate('/discover')}>
                Discover
              </Button>
              <Button variant="primary" onClick={() => navigate('/create')}>
                Create Activity
              </Button>
            </div>
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {activeList.map((act) => {
            const isHost = act.hostId === user?.id;
            return (
              <div
                key={act.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-xs text-slate-500">
                    {isHost ? 'Hosting' : 'Joined'} ·{' '}
                    {act.isDemoSample ? 'Demo Sample' : 'Community Live'} · {act.categoryName} ·{' '}
                    {act.status.charAt(0).toUpperCase() + act.status.slice(1)}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenActivity(act)}
                    className="font-display text-base font-semibold text-[#0B132B] hover:underline text-left cursor-pointer"
                  >
                    {act.title}
                  </button>
                  <p className="text-xs text-slate-600 tabular-nums">
                    {act.date} · {act.time} · {act.venue}, {act.city} · {act.participants.length}/
                    {act.maxParticipants} participants
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button size="sm" variant="secondary" onClick={() => onOpenActivity(act)}>
                    Details
                  </Button>
                  {isHost ? (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => navigate(`/create?edit=${act.id}`)}
                      >
                        Edit
                      </Button>
                      {act.status === 'upcoming' && (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleCancelActivity(act.id)}
                        >
                          Cancel
                        </Button>
                      )}
                    </>
                  ) : (
                    act.status === 'upcoming' && (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleLeaveActivity(act.id)}
                      >
                        Leave
                      </Button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
