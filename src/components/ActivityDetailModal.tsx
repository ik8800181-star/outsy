import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Calendar,
  Clock,
  Flag,
  MapPin,
  Users,
  X,
} from 'lucide-react';
import { useOutsy } from '../context/OutsyContext';
import { submitReport } from '../lib/dataService';
import { Activity } from '../types/outsy';
import { Avatar, Button, ResilientImage } from './ui/Primitives';

interface ActivityDetailModalProps {
  activity: Activity | null;
  onClose: () => void;
  onOpenUser: (username: string) => void;
}

export function ActivityDetailModal({
  activity,
  onClose,
  onOpenUser,
}: ActivityDetailModalProps) {
  const navigate = useNavigate();
  const {
    user,
    savedIds,
    joinRequests,
    handleToggleSave,
    handleRequestJoin,
    handleLeaveActivity,
    handleRespondRequest,
    handleCancelActivity,
  } = useOutsy();

  const [joinMessage, setJoinMessage] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('Inaccurate details');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSent, setReportSent] = useState(false);

  if (!activity) return null;

  const isHost = Boolean(user && activity.hostId === user.id);
  const isJoined = Boolean(user && activity.participants.some((p) => p.userId === user.id));
  const isSaved = savedIds.includes(activity.id);
  const pendingRequest = user
    ? joinRequests.find(
        (r) => r.activityId === activity.id && r.requesterId === user.id && r.status === 'pending'
      )
    : undefined;
  const hostRequests = isHost
    ? joinRequests.filter((r) => r.activityId === activity.id && r.status === 'pending')
    : [];

  const spotsLeft = Math.max(0, activity.maxParticipants - activity.participants.length);

  const onJoinSubmit = async () => {
    if (!user) {
      onClose();
      navigate('/auth');
      return;
    }
    const res = await handleRequestJoin(activity, joinMessage);
    if (res.ok) {
      setFeedbackMsg(
        activity.isDemoSample
          ? 'Joined this Demo Sample activity locally.'
          : 'Join request sent to the host.'
      );
      setJoinMessage('');
    } else {
      setFeedbackMsg(res.error ?? 'Could not join.');
    }
  };

  const onSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onClose();
      navigate('/auth');
      return;
    }
    await submitReport({
      reporterId: user.id,
      activityId: activity.id,
      reason: reportReason,
      details: reportDetails,
    });
    setReportSent(true);
    setReportDetails('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B132B]/55 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl overflow-hidden shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-56 sm:h-64 bg-slate-100">
          <ResilientImage
            src={activity.imageUrl}
            alt={activity.title}
            fallbackTitle={activity.title}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="absolute top-3 right-3 w-9 h-9 rounded-lg bg-white/95 text-[#0B132B] hover:bg-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500 mb-1">
                <span className={activity.isDemoSample ? 'font-medium text-slate-600' : 'font-semibold text-[#3F6212]'}>
                  {activity.isDemoSample ? 'Demo Sample' : 'Community Live'}
                </span>
                {' · '}
                {activity.parentGroup}
                {' · '}
                {activity.categoryName}
                {' · '}
                {activity.status.charAt(0).toUpperCase() + activity.status.slice(1)}
              </p>
              <h2 className="font-display text-2xl font-bold text-[#0B132B] leading-tight">
                {activity.title}
              </h2>
            </div>

            <Button
              variant={isSaved ? 'navy' : 'secondary'}
              size="sm"
              onClick={() => {
                if (!user) {
                  onClose();
                  navigate('/auth');
                  return;
                }
                handleToggleSave(activity.id);
              }}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
              {isSaved ? 'Saved' : 'Save'}
            </Button>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">{activity.description}</p>

          {/* Clean unboxed spec grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 border-y border-slate-100 text-sm tabular-nums">
            <div>
              <span className="text-xs text-slate-500 block">Date & Time</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#0B132B] mt-0.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {activity.date} · {activity.time}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Duration</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#0B132B] mt-0.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {activity.durationMinutes} mins
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Location</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#0B132B] mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {activity.venue}, {activity.city}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Estimated Budget</span>
              <span className="font-medium text-[#0B132B] mt-0.5 block">{activity.budgetLabel}</span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Skill & Setting</span>
              <span className="font-medium text-[#0B132B] mt-0.5 block">
                {activity.skillLevel} · {activity.environment}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Capacity</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#0B132B] mt-0.5">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                {activity.participants.length} / {activity.maxParticipants} ({spotsLeft} left)
              </span>
            </div>
          </div>

          {/* Host & Participants */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Organized by</span>
              <button
                type="button"
                onClick={() => onOpenUser(activity.hostUsername)}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#0B132B] hover:underline cursor-pointer"
              >
                <Avatar name={activity.hostName} src={activity.hostAvatarUrl} size="sm" />
                {activity.hostName}
              </button>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500 mb-2">
                Confirmed Participants ({activity.participants.length})
              </p>
              {activity.participants.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {activity.isDemoSample
                    ? 'Demo Sample activity — no live sign-ups yet. Be the first to try joining.'
                    : 'No participants have joined yet.'}
                </p>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {activity.participants.map((p) => (
                    <button
                      key={p.userId}
                      type="button"
                      onClick={() => onOpenUser(p.username)}
                      className="inline-flex items-center gap-2 text-xs font-medium text-[#0B132B] hover:underline cursor-pointer"
                    >
                      <Avatar name={p.name} src={p.avatarUrl} size="sm" />
                      {p.name}
                      {p.role === 'host' && <span className="text-slate-400">(Host)</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Host Join Request Controls */}
          {isHost && hostRequests.length > 0 && (
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <p className="text-sm font-semibold text-[#0B132B]">
                Pending Join Requests ({hostRequests.length})
              </p>
              {hostRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#F8F9FA] border border-slate-200"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenUser(req.requesterUsername)}
                      className="text-sm font-medium text-[#0B132B] hover:underline cursor-pointer"
                    >
                      {req.requesterName}
                    </button>
                    {req.message && <p className="text-xs text-slate-600 truncate">{req.message}</p>}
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
                      Decline
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {feedbackMsg && (
            <p className="text-sm text-[#3F6212] bg-[#F7FEE7] border border-lime-200 rounded-lg px-3 py-2">
              {feedbackMsg}
            </p>
          )}

          {/* Action Footer */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            {isHost ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  onClick={() => {
                    onClose();
                    navigate(`/create?edit=${activity.id}`);
                  }}
                >
                  Edit Activity
                </Button>
                {activity.status === 'upcoming' && (
                  <Button
                    variant="danger"
                    onClick={async () => {
                      await handleCancelActivity(activity.id);
                      onClose();
                    }}
                  >
                    Cancel Activity
                  </Button>
                )}
              </div>
            ) : isJoined ? (
              <Button
                variant="danger"
                onClick={async () => {
                  await handleLeaveActivity(activity.id);
                  setFeedbackMsg('You left this activity.');
                }}
              >
                Leave Activity
              </Button>
            ) : pendingRequest ? (
              <span className="text-sm font-medium text-slate-600">
                Join request pending host approval
              </span>
            ) : activity.status !== 'upcoming' ? (
              <span className="text-sm font-medium text-slate-500">
                Activity is {activity.status}
              </span>
            ) : spotsLeft === 0 ? (
              <span className="text-sm font-medium text-slate-500">Activity is at capacity</span>
            ) : (
              <div className="flex flex-1 flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={joinMessage}
                  onChange={(e) => setJoinMessage(e.target.value)}
                  placeholder="Optional intro note for the host..."
                  className="flex-1 min-w-[180px] px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B132B]"
                />
                <Button variant="primary" onClick={onJoinSubmit}>
                  {user ? (activity.isDemoSample ? 'Try Joining' : 'Request to Join') : 'Sign In to Join'}
                </Button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowReport(!showReport)}
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-[#0B132B] cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              Report
            </button>
          </div>

          {showReport && (
            <form onSubmit={onSubmitReport} className="pt-3 border-t border-slate-100 space-y-2">
              {reportSent ? (
                <p className="text-xs text-[#3F6212]">Report submitted. Thank you for keeping Outsy safe.</p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    >
                      <option>Inaccurate details</option>
                      <option>Spam or commercial promotion</option>
                      <option>Safety concern</option>
                    </select>
                    <input
                      type="text"
                      value={reportDetails}
                      onChange={(e) => setReportDetails(e.target.value)}
                      placeholder="Additional context (optional)"
                      className="flex-1 text-xs px-3 py-2 border border-slate-200 rounded-lg"
                    />
                    <Button size="sm" variant="secondary" type="submit">
                      Submit Report
                    </Button>
                  </div>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
