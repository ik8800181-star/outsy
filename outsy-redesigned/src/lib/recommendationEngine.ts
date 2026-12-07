import { Activity, PlannerAnswers, RecommendationResult } from '../types/outsy';

const TIME_LIMIT_MINUTES: Record<PlannerAnswers['timeAvailable'], number> = {
  '30m': 45,
  '1h': 75,
  '2h': 135,
  '3-4h': 240,
  'full-day': 600,
};

const BUDGET_LIMIT_PKR: Record<PlannerAnswers['budget'], number> = {
  free: 0,
  'under-500': 500,
  '500-1000': 1000,
  '1000-3000': 3000,
  flexible: Number.MAX_SAFE_INTEGER,
};

const ENERGY_ORDER: Record<PlannerAnswers['energyLevel'], number> = {
  Relaxed: 0,
  Moderate: 1,
  Active: 2,
  'Very energetic': 3,
};

const TIME_LABEL: Record<PlannerAnswers['timeAvailable'], string> = {
  '30m': '30-minute',
  '1h': '1-hour',
  '2h': '2-hour',
  '3-4h': '3–4 hour',
  'full-day': 'full-day',
};

/**
 * Decoupled Personalized Activity Recommendation Engine.
 * Designed as a clean pure-function interface so AI/LLM or collaborative
 * filtering backends can replace or augment this scoring engine without UI changes.
 */
export function recommendActivities(
  answers: PlannerAnswers,
  activities: Activity[]
): RecommendationResult[] {
  const maxMinutes = TIME_LIMIT_MINUTES[answers.timeAvailable];
  const maxBudget = BUDGET_LIMIT_PKR[answers.budget];
  const userEnergyRank = ENERGY_ORDER[answers.energyLevel];

  const upcoming = activities.filter((a) => a.status === 'upcoming');

  const scored: RecommendationResult[] = upcoming.map((activity) => {
    let score = 0;
    const reasons: string[] = [];

    // 1. Interest overlap (0 to 36 points)
    if (answers.interests.length > 0) {
      const matchedInterests = activity.interestTags.filter((tag) =>
        answers.interests.includes(tag)
      );
      if (matchedInterests.length > 0) {
        score += Math.min(36, matchedInterests.length * 18);
        reasons.push(`matches your interest in ${matchedInterests.slice(0, 2).join(' & ').toLowerCase()}`);
      }
    } else {
      score += 12;
    }

    // 2. Duration compatibility (0 to 20 points)
    if (activity.durationMinutes <= maxMinutes) {
      score += 20;
      reasons.push(`fits cleanly inside your ${TIME_LABEL[answers.timeAvailable]} window`);
    } else if (activity.durationMinutes <= maxMinutes + 45) {
      score += 8;
    } else {
      score -= 12;
    }

    // 3. Budget compatibility (0 to 16 points)
    if (activity.estimatedBudgetPkr <= maxBudget) {
      score += 16;
      reasons.push(
        activity.estimatedBudgetPkr === 0
          ? 'costs nothing to join'
          : `stays within your ${answers.budget === 'under-500' ? '500 PKR' : answers.budget} budget`
      );
    } else {
      score -= 10;
    }

    // 4. Energy level alignment (0 to 14 points)
    const activityEnergyRank = ENERGY_ORDER[activity.energyLevel];
    const energyDiff = Math.abs(userEnergyRank - activityEnergyRank);
    if (energyDiff === 0) {
      score += 14;
      reasons.push(`matches your ${answers.energyLevel.toLowerCase()} energy`);
    } else if (energyDiff === 1) {
      score += 7;
    } else {
      score -= 5;
    }

    // 5. Environment match (0 to 10 points)
    if (answers.environment === 'Either' || activity.environment === answers.environment) {
      score += 10;
      if (answers.environment !== 'Either') {
        reasons.push(`takes place ${activity.environment.toLowerCase()}`);
      }
    } else {
      score -= 8;
    }

    // 6. Company / social fit (0 to 10 points)
    if (
      answers.company === 'Open to anything' ||
      (answers.company === 'Looking to meet new people' &&
        (activity.socialMode === 'Meet new people' || activity.socialMode === 'Open to anything')) ||
      (answers.company === 'Alone' && activity.socialMode === 'Solo-friendly') ||
      (answers.company === 'Friends' && activity.maxParticipants >= 4)
    ) {
      score += 10;
      if (answers.company === 'Looking to meet new people') {
        reasons.push('welcomes new faces');
      }
    }

    // 7. City proximity & Live user-hosted boost (+18 points)
    if (
      answers.city.trim() &&
      activity.city.toLowerCase() === answers.city.trim().toLowerCase()
    ) {
      score += 14;
      reasons.push(`is right in ${activity.city}`);
    }
    if (!activity.isDemoSample) {
      score += 8;
    }

    const topReasons = reasons.slice(0, 3);
    const whyItMatches =
      topReasons.length > 0
        ? `Recommended because it ${topReasons.join(', ')}.`
        : `A well-rounded ${activity.environment.toLowerCase()} ${activity.categoryName.toLowerCase()} option aligned with your free time.`;

    return {
      activity,
      score,
      matchReasons: reasons,
      whyItMatches,
    };
  });

  return scored.sort((a, b) => b.score - a.score);
}
