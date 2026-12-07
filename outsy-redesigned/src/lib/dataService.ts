import { CATEGORIES, DEMO_PROFILES, DEMO_SAMPLE_ACTIVITIES, getImageForGroup } from '../data/catalog';
import {
  Activity,
  AppNotification,
  FeedbackSubmission,
  JoinRequest,
  ReportSubmission,
  UserProfile,
} from '../types/outsy';
import { isSupabaseConfigured, supabase } from './supabaseClient';

const STORAGE_KEYS = {
  USER: 'outsy_demo_current_user',
  USERS_DB: 'outsy_demo_users_db',
  ACTIVITIES: 'outsy_demo_activities',
  JOIN_REQUESTS: 'outsy_demo_join_requests',
  SAVED: 'outsy_demo_saved',
  NOTIFICATIONS: 'outsy_demo_notifications',
  FEEDBACK: 'outsy_demo_feedback',
  REPORTS: 'outsy_demo_reports',
};

interface DemoUserRecord {
  profile: UserProfile;
  password: string;
  emailVerified: boolean;
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function sanitizeImageUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/')) return trimmed;
  if (trimmed.startsWith('data:image/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    return '';
  }
  return '';
}

function ensureDemoSeeded(): void {
  const existingActivities = safeRead<Activity[] | null>(STORAGE_KEYS.ACTIVITIES, null);
  if (!existingActivities) {
    safeWrite(STORAGE_KEYS.ACTIVITIES, DEMO_SAMPLE_ACTIVITIES);
  }
  const existingUsers = safeRead<DemoUserRecord[] | null>(STORAGE_KEYS.USERS_DB, null);
  if (!existingUsers) {
    const seeded: DemoUserRecord[] = DEMO_PROFILES.map((profile) => ({
      profile,
      password: '',
      emailVerified: true,
    }));
    safeWrite(STORAGE_KEYS.USERS_DB, seeded);
  }
}

export interface AuthSessionResult {
  user: UserProfile | null;
  emailVerified: boolean;
  mode: 'supabase' | 'demo';
}

export async function getCurrentSession(): Promise<AuthSessionResult> {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase.auth.getSession();
    const authUser = data.session?.user;
    if (!authUser) {
      return { user: null, emailVerified: false, mode: 'supabase' };
    }
    const { data: profileRow } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .single();

    if (profileRow) {
      return {
        user: mapSupabaseProfile(profileRow, authUser.email),
        emailVerified: Boolean(authUser.email_confirmed_at),
        mode: 'supabase',
      };
    }
    return { user: null, emailVerified: false, mode: 'supabase' };
  }

  ensureDemoSeeded();
  const savedUser = safeRead<UserProfile | null>(STORAGE_KEYS.USER, null);
  return {
    user: savedUser,
    emailVerified: Boolean(savedUser),
    mode: 'demo',
  };
}

function mapSupabaseProfile(row: Record<string, unknown>, email?: string): UserProfile {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    username: String(row.username ?? ''),
    email,
    avatarUrl: sanitizeImageUrl(String(row.avatar_url ?? '')),
    city: String(row.city ?? 'Lahore'),
    bio: String(row.bio ?? ''),
    interests: Array.isArray(row.interests) ? (row.interests as UserProfile['interests']) : [],
    privacyPublicProfile: Boolean(row.privacy_public_profile ?? true),
    privacyShowCity: Boolean(row.privacy_show_city ?? true),
    privacyAllowInvites: Boolean(row.privacy_allow_invites ?? true),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

export async function signUpUser(params: {
  email: string;
  password: string;
  name: string;
  username: string;
  city: string;
}): Promise<{ user: UserProfile | null; needsVerification: boolean; error?: string }> {
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanUsername = params.username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (!cleanEmail || !params.password || !params.name.trim() || cleanUsername.length < 3) {
    return {
      user: null,
      needsVerification: false,
      error: 'Please complete all fields (username must be at least 3 alphanumeric characters).',
    };
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: params.password,
      options: {
        data: { name: params.name.trim(), username: cleanUsername, city: params.city },
      },
    });
    if (error) return { user: null, needsVerification: false, error: error.message };
    if (data.user) {
      const profilePayload = {
        id: data.user.id,
        name: params.name.trim(),
        username: cleanUsername,
        city: params.city,
        interests: ['Social activities'],
      };
      await supabase.from('profiles').upsert(profilePayload);
      const user: UserProfile = {
        id: data.user.id,
        name: params.name.trim(),
        username: cleanUsername,
        email: cleanEmail,
        avatarUrl: '',
        city: params.city,
        bio: '',
        interests: ['Social activities'],
        privacyPublicProfile: true,
        privacyShowCity: true,
        privacyAllowInvites: true,
        createdAt: new Date().toISOString(),
      };
      return { user: data.session ? user : null, needsVerification: !data.session };
    }
    return { user: null, needsVerification: true };
  }

  // Local Demo Mode
  ensureDemoSeeded();
  const usersDb = safeRead<DemoUserRecord[]>(STORAGE_KEYS.USERS_DB, []);
  if (usersDb.some((u) => u.profile.email?.toLowerCase() === cleanEmail)) {
    return { user: null, needsVerification: false, error: 'An account with this email already exists.' };
  }
  if (usersDb.some((u) => u.profile.username.toLowerCase() === cleanUsername)) {
    return { user: null, needsVerification: false, error: 'That username is already taken.' };
  }

  const newProfile: UserProfile = {
    id: `user-${crypto.randomUUID()}`,
    name: params.name.trim(),
    username: cleanUsername,
    email: cleanEmail,
    avatarUrl: '',
    city: params.city || 'Lahore',
    bio: '',
    interests: ['Social activities', 'Exploration'],
    privacyPublicProfile: true,
    privacyShowCity: true,
    privacyAllowInvites: true,
    createdAt: new Date().toISOString(),
  };

  usersDb.push({ profile: newProfile, password: params.password, emailVerified: true });
  safeWrite(STORAGE_KEYS.USERS_DB, usersDb);
  safeWrite(STORAGE_KEYS.USER, newProfile);

  await pushNotification({
    userId: newProfile.id,
    type: 'activity_reminder',
    title: 'Welcome to Outsy',
    body: 'Your account is ready. Try "I\'m Free" or publish your first meetup.',
  });

  return { user: newProfile, needsVerification: false };
}

export async function signInUser(params: {
  email: string;
  password: string;
}): Promise<{ user: UserProfile | null; error?: string }> {
  const cleanEmail = params.email.trim().toLowerCase();

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: params.password,
    });
    if (error) return { user: null, error: error.message };
    if (data.user) {
      const { data: profileRow } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();
      if (profileRow) {
        return { user: mapSupabaseProfile(profileRow, data.user.email) };
      }
    }
    return { user: null, error: 'Profile could not be loaded.' };
  }

  ensureDemoSeeded();
  const usersDb = safeRead<DemoUserRecord[]>(STORAGE_KEYS.USERS_DB, []);
  const matched = usersDb.find(
    (u) => u.profile.email?.toLowerCase() === cleanEmail && u.password && u.password === params.password
  );
  if (!matched) {
    return {
      user: null,
      error: 'Invalid email or password. Create an account first or use quick demo sign-in.',
    };
  }
  safeWrite(STORAGE_KEYS.USER, matched.profile);
  return { user: matched.profile };
}

export async function signInDemoQuickAccount(): Promise<UserProfile> {
  ensureDemoSeeded();
  const usersDb = safeRead<DemoUserRecord[]>(STORAGE_KEYS.USERS_DB, []);
  let guest = usersDb.find((u) => u.profile.id === 'demo-user-alex');
  if (!guest) {
    const profile: UserProfile = {
      id: 'demo-user-alex',
      name: 'Alex Morgan',
      username: 'alexmorgan',
      email: 'alex@outsy.app',
      avatarUrl: '',
      city: 'Lahore',
      bio: 'Exploring local sports, specialty coffee spots, and weekend creative workshops.',
      interests: ['Sports', 'Creativity', 'Exploration', 'Social activities'],
      privacyPublicProfile: true,
      privacyShowCity: true,
      privacyAllowInvites: true,
      createdAt: new Date().toISOString(),
    };
    guest = { profile, password: '', emailVerified: true };
    usersDb.push(guest);
    safeWrite(STORAGE_KEYS.USERS_DB, usersDb);
  }
  safeWrite(STORAGE_KEYS.USER, guest.profile);
  return guest.profile;
}

export async function requestPasswordReset(email: string): Promise<{ ok: boolean; message: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return { ok: false, message: 'Enter your email address.' };

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${window.location.origin}/auth`,
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: 'Password reset link sent to your email.' };
  }

  return {
    ok: true,
    message: `Demo mode: If ${cleanEmail} exists, a password reset confirmation is simulated locally.`,
  };
}

export async function signOutUser(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
    return;
  }
  localStorage.removeItem(STORAGE_KEYS.USER);
}

export async function updateUserProfile(updated: UserProfile): Promise<UserProfile> {
  if (isSupabaseConfigured && supabase) {
    await supabase
      .from('profiles')
      .update({
        name: updated.name,
        username: updated.username,
        avatar_url: updated.avatarUrl,
        city: updated.city,
        bio: updated.bio,
        interests: updated.interests,
        privacy_public_profile: updated.privacyPublicProfile,
        privacy_show_city: updated.privacyShowCity,
        privacy_allow_invites: updated.privacyAllowInvites,
        updated_at: new Date().toISOString(),
      })
      .eq('id', updated.id);
    return updated;
  }

  ensureDemoSeeded();
  const usersDb = safeRead<DemoUserRecord[]>(STORAGE_KEYS.USERS_DB, []);
  const idx = usersDb.findIndex((u) => u.profile.id === updated.id);
  if (idx >= 0) {
    usersDb[idx].profile = updated;
    safeWrite(STORAGE_KEYS.USERS_DB, usersDb);
  }
  safeWrite(STORAGE_KEYS.USER, updated);
  return updated;
}

export async function getProfileByUsername(username: string): Promise<UserProfile | null> {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('username', username)
      .single();
    return data ? mapSupabaseProfile(data) : null;
  }
  ensureDemoSeeded();
  const usersDb = safeRead<DemoUserRecord[]>(STORAGE_KEYS.USERS_DB, []);
  const found = usersDb.find((u) => u.profile.username.toLowerCase() === username.toLowerCase());
  return found ? found.profile : null;
}

export async function getAllActivities(): Promise<Activity[]> {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase
      .from('activities')
      .select('*, host:profiles!activities_host_id_fkey(*), members:activity_members(user_id, role, user:profiles(*))')
      .order('activity_date', { ascending: true });

    if (data && data.length > 0) {
      return data.map((row: Record<string, unknown>) => {
        const host = (row.host ?? {}) as Record<string, unknown>;
        const cat = CATEGORIES.find((c) => c.slug === row.category_slug);
        const members = Array.isArray(row.members) ? row.members : [];
        return {
          id: String(row.id),
          hostId: String(row.host_id),
          hostName: String(host.name ?? 'Host'),
          hostUsername: String(host.username ?? 'host'),
          hostAvatarUrl: sanitizeImageUrl(String(host.avatar_url ?? '')),
          title: String(row.title),
          categorySlug: String(row.category_slug),
          categoryName: cat?.name ?? String(row.category_slug),
          parentGroup: (cat?.parentGroup ?? row.parent_group) as Activity['parentGroup'],
          description: String(row.description),
          date: String(row.activity_date),
          time: String(row.activity_time),
          durationMinutes: Number(row.duration_minutes ?? 120),
          city: String(row.city),
          venue: String(row.venue),
          maxParticipants: Number(row.max_participants ?? 8),
          participants: members.map((m: Record<string, unknown>) => {
            const u = (m.user ?? {}) as Record<string, unknown>;
            return {
              userId: String(m.user_id),
              name: String(u.name ?? ''),
              username: String(u.username ?? ''),
              avatarUrl: sanitizeImageUrl(String(u.avatar_url ?? '')),
              role: (m.role === 'host' ? 'host' : 'participant') as 'host' | 'participant',
            };
          }),
          skillLevel: row.skill_level as Activity['skillLevel'],
          estimatedBudgetPkr: Number(row.estimated_budget_pkr ?? 0),
          budgetLabel: String(row.budget_label ?? 'Free'),
          environment: row.environment as Activity['environment'],
          energyLevel: row.energy_level as Activity['energyLevel'],
          socialMode: (row.social_mode ?? 'Meet new people') as Activity['socialMode'],
          interestTags: ['Social activities'],
          imageUrl: sanitizeImageUrl(String(row.image_url ?? '')) || getImageForGroup(cat?.parentGroup ?? 'Social', String(row.category_slug)),
          status: row.status as Activity['status'],
          isDemoSample: Boolean(row.is_demo_sample),
          createdAt: String(row.created_at),
        };
      });
    }
    return DEMO_SAMPLE_ACTIVITIES;
  }

  ensureDemoSeeded();
  return safeRead<Activity[]>(STORAGE_KEYS.ACTIVITIES, DEMO_SAMPLE_ACTIVITIES);
}

export async function createOrUpdateActivity(
  payload: Omit<Activity, 'id' | 'createdAt' | 'participants' | 'isDemoSample'> & { id?: string },
  currentUser: UserProfile
): Promise<Activity> {
  const safeImg = sanitizeImageUrl(payload.imageUrl) || getImageForGroup(payload.parentGroup, payload.categorySlug);

  if (isSupabaseConfigured && supabase) {
    if (payload.id) {
      await supabase
        .from('activities')
        .update({
          title: payload.title,
          category_slug: payload.categorySlug,
          parent_group: payload.parentGroup,
          description: payload.description,
          activity_date: payload.date,
          activity_time: payload.time,
          duration_minutes: payload.durationMinutes,
          city: payload.city,
          venue: payload.venue,
          max_participants: payload.maxParticipants,
          skill_level: payload.skillLevel,
          estimated_budget_pkr: payload.estimatedBudgetPkr,
          budget_label: payload.budgetLabel,
          environment: payload.environment,
          energy_level: payload.energyLevel,
          social_mode: payload.socialMode,
          image_url: safeImg,
          status: payload.status,
          updated_at: new Date().toISOString(),
        })
        .eq('id', payload.id)
        .eq('host_id', currentUser.id);
    } else {
      const { data } = await supabase
        .from('activities')
        .insert({
          host_id: currentUser.id,
          title: payload.title,
          category_slug: payload.categorySlug,
          parent_group: payload.parentGroup,
          description: payload.description,
          activity_date: payload.date,
          activity_time: payload.time,
          duration_minutes: payload.durationMinutes,
          city: payload.city,
          venue: payload.venue,
          max_participants: payload.maxParticipants,
          skill_level: payload.skillLevel,
          estimated_budget_pkr: payload.estimatedBudgetPkr,
          budget_label: payload.budgetLabel,
          environment: payload.environment,
          energy_level: payload.energyLevel,
          social_mode: payload.socialMode,
          image_url: safeImg,
          status: 'upcoming',
          is_demo_sample: false,
        })
        .select()
        .single();
      if (data) {
        await supabase.from('activity_members').insert({
          activity_id: data.id,
          user_id: currentUser.id,
          role: 'host',
        });
      }
    }
    const all = await getAllActivities();
    return all.find((a) => a.title === payload.title && a.hostId === currentUser.id) ?? all[0];
  }

  ensureDemoSeeded();
  const list = safeRead<Activity[]>(STORAGE_KEYS.ACTIVITIES, DEMO_SAMPLE_ACTIVITIES);

  if (payload.id) {
    const idx = list.findIndex((a) => a.id === payload.id);
    if (idx >= 0) {
      const updated: Activity = {
        ...list[idx],
        ...payload,
        imageUrl: safeImg,
        isDemoSample: false,
      };
      list[idx] = updated;
      safeWrite(STORAGE_KEYS.ACTIVITIES, list);

      for (const p of updated.participants) {
        if (p.userId !== currentUser.id) {
          await pushNotification({
            userId: p.userId,
            type: 'activity_update',
            title: 'Activity updated',
            body: `${updated.title} details were updated by ${currentUser.name}.`,
            relatedActivityId: updated.id,
          });
        }
      }
      return updated;
    }
  }

  const created: Activity = {
    ...payload,
    id: `live-${crypto.randomUUID()}`,
    imageUrl: safeImg,
    participants: [
      {
        userId: currentUser.id,
        name: currentUser.name,
        username: currentUser.username,
        avatarUrl: currentUser.avatarUrl,
        role: 'host',
      },
    ],
    isDemoSample: false,
    createdAt: new Date().toISOString(),
  };

  list.unshift(created);
  safeWrite(STORAGE_KEYS.ACTIVITIES, list);
  return created;
}

export async function cancelHostedActivity(activityId: string, hostId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase
      .from('activities')
      .update({ status: 'cancelled' })
      .eq('id', activityId)
      .eq('host_id', hostId);
    return;
  }

  const list = safeRead<Activity[]>(STORAGE_KEYS.ACTIVITIES, DEMO_SAMPLE_ACTIVITIES);
  const idx = list.findIndex((a) => a.id === activityId && a.hostId === hostId);
  if (idx >= 0) {
    list[idx].status = 'cancelled';
    safeWrite(STORAGE_KEYS.ACTIVITIES, list);

    for (const p of list[idx].participants) {
      if (p.userId !== hostId) {
        await pushNotification({
          userId: p.userId,
          type: 'activity_cancelled',
          title: 'Activity cancelled',
          body: `${list[idx].title} has been cancelled by the host.`,
          relatedActivityId: activityId,
        });
      }
    }
  }
}

export async function getJoinRequests(): Promise<JoinRequest[]> {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase
      .from('join_requests')
      .select('*, requester:profiles!join_requests_requester_id_fkey(*)')
      .order('created_at', { ascending: false });

    if (!data) return [];
    return data.map((row: Record<string, unknown>) => {
      const req = (row.requester ?? {}) as Record<string, unknown>;
      return {
        id: String(row.id),
        activityId: String(row.activity_id),
        requesterId: String(row.requester_id),
        requesterName: String(req.name ?? 'User'),
        requesterUsername: String(req.username ?? 'user'),
        requesterAvatarUrl: sanitizeImageUrl(String(req.avatar_url ?? '')),
        message: String(row.message ?? ''),
        status: row.status as JoinRequest['status'],
        createdAt: String(row.created_at),
      };
    });
  }

  return safeRead<JoinRequest[]>(STORAGE_KEYS.JOIN_REQUESTS, []);
}

export async function requestToJoinActivity(
  activity: Activity,
  user: UserProfile,
  message = ''
): Promise<{ ok: boolean; error?: string }> {
  if (activity.status !== 'upcoming') {
    return { ok: false, error: 'This activity is no longer open.' };
  }
  if (activity.participants.some((p) => p.userId === user.id)) {
    return { ok: false, error: 'You are already a participant.' };
  }
  if (activity.participants.length >= activity.maxParticipants) {
    return { ok: false, error: 'This activity has reached maximum capacity.' };
  }

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('join_requests').insert({
      activity_id: activity.id,
      requester_id: user.id,
      message,
      status: 'pending',
    });
    if (error) return { ok: false, error: error.message };

    await pushNotification({
      userId: activity.hostId,
      type: 'join_request',
      title: 'New join request',
      body: `${user.name} requested to join "${activity.title}".`,
      relatedActivityId: activity.id,
    });
    return { ok: true };
  }

  const requests = safeRead<JoinRequest[]>(STORAGE_KEYS.JOIN_REQUESTS, []);
  if (requests.some((r) => r.activityId === activity.id && r.requesterId === user.id && r.status === 'pending')) {
    return { ok: false, error: 'Join request already pending.' };
  }

  // If this is a Demo Sample activity, auto-accept into participant list locally so the user can test joining & My Activities smoothly!
  if (activity.isDemoSample) {
    const list = safeRead<Activity[]>(STORAGE_KEYS.ACTIVITIES, DEMO_SAMPLE_ACTIVITIES);
    const idx = list.findIndex((a) => a.id === activity.id);
    if (idx >= 0) {
      list[idx].participants.push({
        userId: user.id,
        name: user.name,
        username: user.username,
        avatarUrl: user.avatarUrl,
        role: 'participant',
      });
      safeWrite(STORAGE_KEYS.ACTIVITIES, list);
      await pushNotification({
        userId: user.id,
        type: 'request_accepted',
        title: 'Joined demo activity',
        body: `You joined "${activity.title}" (Demo Sample).`,
        relatedActivityId: activity.id,
      });
      return { ok: true };
    }
  }

  const req: JoinRequest = {
    id: `req-${crypto.randomUUID()}`,
    activityId: activity.id,
    requesterId: user.id,
    requesterName: user.name,
    requesterUsername: user.username,
    requesterAvatarUrl: user.avatarUrl,
    message,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  requests.unshift(req);
  safeWrite(STORAGE_KEYS.JOIN_REQUESTS, requests);

  await pushNotification({
    userId: activity.hostId,
    type: 'join_request',
    title: 'New join request',
    body: `${user.name} wants to join "${activity.title}".`,
    relatedActivityId: activity.id,
  });

  return { ok: true };
}

export async function respondToJoinRequest(
  requestId: string,
  decision: 'accepted' | 'rejected'
): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { data: req } = await supabase
      .from('join_requests')
      .update({ status: decision, updated_at: new Date().toISOString() })
      .eq('id', requestId)
      .select()
      .single();

    if (req && decision === 'accepted') {
      await supabase.from('activity_members').insert({
        activity_id: req.activity_id,
        user_id: req.requester_id,
        role: 'participant',
      });
    }
    if (req) {
      await pushNotification({
        userId: req.requester_id,
        type: decision === 'accepted' ? 'request_accepted' : 'request_rejected',
        title: decision === 'accepted' ? 'Join request accepted' : 'Join request declined',
        body:
          decision === 'accepted'
            ? 'Your request to join the activity was accepted.'
            : 'The host was unable to accept your join request.',
        relatedActivityId: req.activity_id,
      });
    }
    return;
  }

  const requests = safeRead<JoinRequest[]>(STORAGE_KEYS.JOIN_REQUESTS, []);
  const idx = requests.findIndex((r) => r.id === requestId);
  if (idx < 0) return;

  requests[idx].status = decision;
  safeWrite(STORAGE_KEYS.JOIN_REQUESTS, requests);

  const req = requests[idx];
  const activities = safeRead<Activity[]>(STORAGE_KEYS.ACTIVITIES, DEMO_SAMPLE_ACTIVITIES);
  const actIdx = activities.findIndex((a) => a.id === req.activityId);

  if (actIdx >= 0 && decision === 'accepted') {
    const act = activities[actIdx];
    if (
      act.participants.length < act.maxParticipants &&
      !act.participants.some((p) => p.userId === req.requesterId)
    ) {
      act.participants.push({
        userId: req.requesterId,
        name: req.requesterName,
        username: req.requesterUsername,
        avatarUrl: req.requesterAvatarUrl,
        role: 'participant',
      });
      safeWrite(STORAGE_KEYS.ACTIVITIES, activities);
    }
  }

  await pushNotification({
    userId: req.requesterId,
    type: decision === 'accepted' ? 'request_accepted' : 'request_rejected',
    title: decision === 'accepted' ? 'Join request accepted' : 'Join request declined',
    body:
      decision === 'accepted'
        ? `You're confirmed for "${activities[actIdx]?.title ?? 'the activity'}".`
        : `Your join request for "${activities[actIdx]?.title ?? 'the activity'}" was declined.`,
    relatedActivityId: req.activityId,
  });
}

export async function leaveActivity(activityId: string, userId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase
      .from('activity_members')
      .delete()
      .eq('activity_id', activityId)
      .eq('user_id', userId);
    return;
  }

  const list = safeRead<Activity[]>(STORAGE_KEYS.ACTIVITIES, DEMO_SAMPLE_ACTIVITIES);
  const idx = list.findIndex((a) => a.id === activityId);
  if (idx >= 0) {
    list[idx].participants = list[idx].participants.filter((p) => p.userId !== userId);
    safeWrite(STORAGE_KEYS.ACTIVITIES, list);
  }
}

export async function getSavedActivityIds(userId?: string): Promise<string[]> {
  if (!userId) return [];
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase
      .from('saved_activities')
      .select('activity_id')
      .eq('user_id', userId);
    return data ? data.map((r: { activity_id: string }) => r.activity_id) : [];
  }
  const map = safeRead<Record<string, string[]>>(STORAGE_KEYS.SAVED, {});
  return map[userId] ?? [];
}

export async function toggleSaveActivity(userId: string, activityId: string): Promise<string[]> {
  if (isSupabaseConfigured && supabase) {
    const existing = await getSavedActivityIds(userId);
    if (existing.includes(activityId)) {
      await supabase
        .from('saved_activities')
        .delete()
        .eq('user_id', userId)
        .eq('activity_id', activityId);
      return existing.filter((id) => id !== activityId);
    }
    await supabase.from('saved_activities').insert({ user_id: userId, activity_id: activityId });
    return [...existing, activityId];
  }

  const map = safeRead<Record<string, string[]>>(STORAGE_KEYS.SAVED, {});
  const current = map[userId] ?? [];
  const next = current.includes(activityId)
    ? current.filter((id) => id !== activityId)
    : [...current, activityId];
  map[userId] = next;
  safeWrite(STORAGE_KEYS.SAVED, map);
  return next;
}

export async function getNotifications(userId?: string): Promise<AppNotification[]> {
  if (!userId) return [];
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(30);
    if (!data) return [];
    return data.map((n: Record<string, unknown>) => ({
      id: String(n.id),
      userId: String(n.user_id),
      type: n.type as AppNotification['type'],
      title: String(n.title),
      body: String(n.body),
      relatedActivityId: n.related_activity_id ? String(n.related_activity_id) : undefined,
      isRead: Boolean(n.is_read),
      createdAt: String(n.created_at),
    }));
  }
  const all = safeRead<AppNotification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
  return all.filter((n) => n.userId === userId);
}

export async function pushNotification(
  input: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>
): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('notifications').insert({
      user_id: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      related_activity_id: input.relatedActivityId ?? null,
    });
    return;
  }
  const all = safeRead<AppNotification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
  all.unshift({
    ...input,
    id: `notif-${crypto.randomUUID()}`,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
  safeWrite(STORAGE_KEYS.NOTIFICATIONS, all.slice(0, 50));
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId);
    return;
  }
  const all = safeRead<AppNotification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
  safeWrite(
    STORAGE_KEYS.NOTIFICATIONS,
    all.map((n) => (n.userId === userId ? { ...n, isRead: true } : n))
  );
}

export async function uploadMediaFile(file: File, folder: 'activities' | 'avatars'): Promise<string> {
  const maxBytes = 2 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('Image must be smaller than 2 MB.');
  }
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files are allowed.');
  }

  if (isSupabaseConfigured && supabase) {
    const ext = file.name.split('.').pop() || 'jpg';
    const filePath = `${folder}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from('outsy-media').upload(filePath, file);
    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from('outsy-media').getPublicUrl(filePath);
    return data.publicUrl;
  }

  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.readAsDataURL(file);
  });
}

export async function submitFeedback(input: Omit<FeedbackSubmission, 'id' | 'createdAt'>): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('feedback').insert({
      user_id: input.userId ?? null,
      category: input.category,
      message: input.message,
      rating: input.rating,
    });
    return;
  }
  const existing = safeRead<FeedbackSubmission[]>(STORAGE_KEYS.FEEDBACK, []);
  existing.unshift({ ...input, id: `fb-${crypto.randomUUID()}`, createdAt: new Date().toISOString() });
  safeWrite(STORAGE_KEYS.FEEDBACK, existing);
}

export async function submitReport(input: Omit<ReportSubmission, 'id' | 'createdAt'>): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('reports').insert({
      reporter_id: input.reporterId,
      activity_id: input.activityId ?? null,
      reason: input.reason,
      details: input.details,
    });
    return;
  }
  const existing = safeRead<ReportSubmission[]>(STORAGE_KEYS.REPORTS, []);
  existing.unshift({ ...input, id: `rep-${crypto.randomUUID()}`, createdAt: new Date().toISOString() });
  safeWrite(STORAGE_KEYS.REPORTS, existing);
}
