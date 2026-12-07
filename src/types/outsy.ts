export type ParentCategoryGroup =
  | 'Sports & Fitness'
  | 'Social'
  | 'Creative'
  | 'Learning & Exploration';

export type SkillLevel = 'All Levels' | 'Beginner' | 'Intermediate' | 'Advanced';
export type EnvironmentType = 'Indoor' | 'Outdoor';
export type EnergyLevel = 'Relaxed' | 'Moderate' | 'Active' | 'Very energetic';
export type ActivityStatus = 'upcoming' | 'completed' | 'cancelled';

export type InterestTag =
  | 'Sports'
  | 'Fitness'
  | 'Food'
  | 'Learning'
  | 'Creativity'
  | 'Exploration'
  | 'Entertainment'
  | 'Social activities';

export interface CategoryDefinition {
  slug: string;
  name: string;
  parentGroup: ParentCategoryGroup;
}

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  email?: string;
  avatarUrl: string;
  city: string;
  bio: string;
  interests: InterestTag[];
  privacyPublicProfile: boolean;
  privacyShowCity: boolean;
  privacyAllowInvites: boolean;
  createdAt: string;
}

export interface Activity {
  id: string;
  hostId: string;
  hostName: string;
  hostUsername: string;
  hostAvatarUrl: string;
  title: string;
  categorySlug: string;
  categoryName: string;
  parentGroup: ParentCategoryGroup;
  description: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm or readable
  durationMinutes: number;
  city: string;
  venue: string;
  maxParticipants: number;
  participants: Array<{
    userId: string;
    name: string;
    username: string;
    avatarUrl: string;
    role: 'host' | 'participant';
  }>;
  skillLevel: SkillLevel;
  estimatedBudgetPkr: number;
  budgetLabel: string;
  environment: EnvironmentType;
  energyLevel: EnergyLevel;
  socialMode: 'Solo-friendly' | 'Friends' | 'Meet new people' | 'Open to anything';
  interestTags: InterestTag[];
  imageUrl: string;
  status: ActivityStatus;
  isDemoSample: boolean;
  createdAt: string;
}

export interface JoinRequest {
  id: string;
  activityId: string;
  requesterId: string;
  requesterName: string;
  requesterUsername: string;
  requesterAvatarUrl: string;
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
}

export type NotificationType =
  | 'join_request'
  | 'request_accepted'
  | 'request_rejected'
  | 'activity_reminder'
  | 'activity_update'
  | 'activity_cancelled'
  | 'new_participant';

export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  relatedActivityId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface PlannerAnswers {
  timeAvailable: '30m' | '1h' | '2h' | '3-4h' | 'full-day';
  budget: 'free' | 'under-500' | '500-1000' | '1000-3000' | 'flexible';
  energyLevel: EnergyLevel;
  company: 'Alone' | 'Friends' | 'Looking to meet new people' | 'Open to anything';
  environment: 'Indoor' | 'Outdoor' | 'Either';
  interests: InterestTag[];
  city: string;
  usedGeolocation?: boolean;
}

export interface RecommendationResult {
  activity: Activity;
  score: number;
  matchReasons: string[];
  whyItMatches: string;
}

export interface FeedbackSubmission {
  id: string;
  userId?: string;
  category: string;
  message: string;
  rating: number;
  createdAt: string;
}

export interface ReportSubmission {
  id: string;
  reporterId: string;
  activityId?: string;
  reason: string;
  details: string;
  createdAt: string;
}
