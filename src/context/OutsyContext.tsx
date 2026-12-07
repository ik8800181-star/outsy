import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  cancelHostedActivity,
  createOrUpdateActivity,
  getAllActivities,
  getCurrentSession,
  getJoinRequests,
  getNotifications,
  getSavedActivityIds,
  leaveActivity,
  markAllNotificationsRead,
  requestToJoinActivity,
  respondToJoinRequest,
  signInDemoQuickAccount,
  signOutUser,
  toggleSaveActivity,
  updateUserProfile,
} from '../lib/dataService';
import { Activity, AppNotification, JoinRequest, UserProfile } from '../types/outsy';

interface OutsyContextValue {
  user: UserProfile | null;
  authMode: 'supabase' | 'demo';
  loading: boolean;
  activities: Activity[];
  savedIds: string[];
  joinRequests: JoinRequest[];
  notifications: AppNotification[];
  selectedCity: string;
  setSelectedCity: (city: string) => void;
  refreshAll: () => Promise<void>;
  handleQuickDemoLogin: () => Promise<void>;
  handleLogout: () => Promise<void>;
  handleUpdateProfile: (profile: UserProfile) => Promise<void>;
  handleToggleSave: (activityId: string) => Promise<boolean>;
  handleRequestJoin: (activity: Activity, message?: string) => Promise<{ ok: boolean; error?: string }>;
  handleLeaveActivity: (activityId: string) => Promise<void>;
  handleRespondRequest: (requestId: string, decision: 'accepted' | 'rejected') => Promise<void>;
  handleSaveActivityForm: (
    payload: Omit<Activity, 'id' | 'createdAt' | 'participants' | 'isDemoSample'> & { id?: string }
  ) => Promise<Activity | null>;
  handleCancelActivity: (activityId: string) => Promise<void>;
  handleMarkNotificationsRead: () => Promise<void>;
}

const OutsyContext = createContext<OutsyContextValue | null>(null);

export function OutsyProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authMode, setAuthMode] = useState<'supabase' | 'demo'>('demo');
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [selectedCity, setSelectedCity] = useState<string>('All Cities');

  const refreshAll = useCallback(async () => {
    const session = await getCurrentSession();
    setUser(session.user);
    setAuthMode(session.mode);

    const [allActs, reqs] = await Promise.all([getAllActivities(), getJoinRequests()]);
    setActivities(allActs);
    setJoinRequests(reqs);

    if (session.user) {
      const [saved, notifs] = await Promise.all([
        getSavedActivityIds(session.user.id),
        getNotifications(session.user.id),
      ]);
      setSavedIds(saved);
      setNotifications(notifs);
    } else {
      setSavedIds([]);
      setNotifications([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleQuickDemoLogin = async () => {
    await signInDemoQuickAccount();
    await refreshAll();
  };

  const handleLogout = async () => {
    await signOutUser();
    await refreshAll();
  };

  const handleUpdateProfile = async (profile: UserProfile) => {
    const updated = await updateUserProfile(profile);
    setUser(updated);
    await refreshAll();
  };

  const handleToggleSave = async (activityId: string): Promise<boolean> => {
    if (!user) return false;
    const next = await toggleSaveActivity(user.id, activityId);
    setSavedIds(next);
    return true;
  };

  const handleRequestJoin = async (activity: Activity, message = '') => {
    if (!user) {
      return { ok: false, error: 'Please sign in to join activities.' };
    }
    const res = await requestToJoinActivity(activity, user, message);
    if (res.ok) await refreshAll();
    return res;
  };

  const handleLeaveActivity = async (activityId: string) => {
    if (!user) return;
    await leaveActivity(activityId, user.id);
    await refreshAll();
  };

  const handleRespondRequest = async (requestId: string, decision: 'accepted' | 'rejected') => {
    await respondToJoinRequest(requestId, decision);
    await refreshAll();
  };

  const handleSaveActivityForm = async (
    payload: Omit<Activity, 'id' | 'createdAt' | 'participants' | 'isDemoSample'> & { id?: string }
  ) => {
    if (!user) return null;
    const saved = await createOrUpdateActivity(payload, user);
    await refreshAll();
    return saved;
  };

  const handleCancelActivity = async (activityId: string) => {
    if (!user) return;
    await cancelHostedActivity(activityId, user.id);
    await refreshAll();
  };

  const handleMarkNotificationsRead = async () => {
    if (!user) return;
    await markAllNotificationsRead(user.id);
    const next = await getNotifications(user.id);
    setNotifications(next);
  };

  return (
    <OutsyContext.Provider
      value={{
        user,
        authMode,
        loading,
        activities,
        savedIds,
        joinRequests,
        notifications,
        selectedCity,
        setSelectedCity,
        refreshAll,
        handleQuickDemoLogin,
        handleLogout,
        handleUpdateProfile,
        handleToggleSave,
        handleRequestJoin,
        handleLeaveActivity,
        handleRespondRequest,
        handleSaveActivityForm,
        handleCancelActivity,
        handleMarkNotificationsRead,
      }}
    >
      {children}
    </OutsyContext.Provider>
  );
}

export function useOutsy() {
  const ctx = useContext(OutsyContext);
  if (!ctx) throw new Error('useOutsy must be used within OutsyProvider');
  return ctx;
}
