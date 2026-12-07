import { Bookmark, MapPin, Users } from 'lucide-react';
import { Activity } from '../types/outsy';
import { Avatar, Button, ResilientImage } from './ui/Primitives';

interface ActivityCardProps {
  activity: Activity;
  isSaved: boolean;
  isJoined: boolean;
  isPending?: boolean;
  onOpen: (activity: Activity) => void;
  onToggleSave: (activityId: string) => void;
  onOpenHost?: (username: string) => void;
}

export function ActivityCard({
  activity,
  isSaved,
  isJoined,
  isPending = false,
  onOpen,
  onToggleSave,
  onOpenHost,
}: ActivityCardProps) {
  const spotsTaken = activity.participants.length;
  const spotsLeft = Math.max(0, activity.maxParticipants - spotsTaken);

  return (
    <article className="group bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col card-lift">
      <div
        onClick={() => onOpen(activity)}
        className="relative aspect-[16/11] overflow-hidden cursor-pointer bg-slate-100"
      >
        <ResilientImage
          src={activity.imageUrl}
          alt={activity.title}
          fallbackTitle={activity.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
        />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0B132B]/60 to-transparent pointer-events-none" />
        <span className="absolute left-3 bottom-3 px-2.5 py-1 rounded-full bg-[#A3E635] text-[#0B132B] text-[11px] font-semibold shadow-sm">
          {activity.categoryName}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(activity.id);
          }}
          aria-label={isSaved ? 'Remove from saved' : 'Save activity'}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center shadow-md transition-all hover:scale-105 cursor-pointer ${
            isSaved
              ? 'bg-[#0B132B] text-[#A3E635]'
              : 'bg-white/95 text-[#0B132B] hover:bg-white'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        {/* Clean unboxed zero-pill metadata line */}
        <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-xs text-slate-500 mb-1.5">
          <span className={activity.isDemoSample ? 'font-medium text-slate-600' : 'font-semibold text-[#3F6212]'}>
            {activity.isDemoSample ? 'Demo Sample' : 'Community Live'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{activity.environment}</span>
        </div>

        <h3
          onClick={() => onOpen(activity)}
          className="font-display text-[17px] font-semibold text-[#0B132B] leading-snug mb-1.5 cursor-pointer hover:underline line-clamp-2"
        >
          {activity.title}
        </h3>

        <p className="text-sm text-slate-600 line-clamp-2 mb-3 leading-relaxed">
          {activity.description}
        </p>

        <div className="mt-auto space-y-2.5 pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
            <span className="inline-flex items-center gap-1 truncate max-w-[58%]">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">
                {activity.city} · {activity.venue}
              </span>
            </span>
            <span className="shrink-0 font-medium text-[#0B132B]">{activity.budgetLabel}</span>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
            <span>
              {activity.date} · {activity.time}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              {spotsLeft > 0 ? `${spotsLeft} of ${activity.maxParticipants} left` : 'Full'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => onOpenHost?.(activity.hostUsername)}
              className="inline-flex items-center gap-2 text-xs text-slate-600 hover:text-[#0B132B] min-w-0 cursor-pointer"
            >
              <Avatar name={activity.hostName} src={activity.hostAvatarUrl} size="sm" />
              <span className="truncate">{activity.hostName}</span>
            </button>

            <Button
              size="sm"
              variant={isJoined ? 'secondary' : 'navy'}
              onClick={() => onOpen(activity)}
            >
              {activity.status === 'cancelled'
                ? 'Cancelled'
                : isJoined
                ? 'Joined'
                : isPending
                ? 'Requested'
                : 'View Details'}
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
