import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bookmark,
  CalendarCheck,
  Compass,
  Home,
  Menu,
  MessageSquare,
  PlusCircle,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { GLOBAL_CITIES } from '../data/catalog';
import { useOutsy } from '../context/OutsyContext';
import { submitFeedback } from '../lib/dataService';
import { Avatar, Button, OutsyLogo } from './ui/Primitives';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/im-free', label: "I'm Free", icon: Sparkles },
  { to: '/create', label: 'Create Activity', icon: PlusCircle },
  { to: '/saved', label: 'Saved', icon: Bookmark },
  { to: '/my-activities', label: 'My Activities', icon: CalendarCheck },
  { to: '/profile', label: 'Profile', icon: User },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const {
    user,
    authMode,
    notifications,
    selectedCity,
    setSelectedCity,
    handleMarkNotificationsRead,
  } = useOutsy();
  const location = useLocation();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [fbCategory, setFbCategory] = useState('Feature idea');
  const [fbMessage, setFbMessage] = useState('');
  const [fbRating, setFbRating] = useState(5);
  const [fbDone, setFbDone] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const currentNav = NAV_ITEMS.find((item) => item.to === location.pathname);
  const pageTitle = currentNav?.label ?? (location.pathname === '/auth' ? 'Account' : 'Outsy');

  const onFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbMessage.trim()) return;
    await submitFeedback({
      userId: user?.id,
      category: fbCategory,
      message: fbMessage.trim(),
      rating: fbRating,
    });
    setFbDone(true);
    setFbMessage('');
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#0B132B] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 bg-gradient-to-b from-[#0B132B] to-[#060B19] text-white border-r border-[#162244] z-30">
        <div className="h-16 px-6 flex items-center border-b border-white/10">
          <NavLink to="/" className="focus-visible:outline-none">
            <OutsyLogo dark />
          </NavLink>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#A3E635] text-[#0B132B] font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/8'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <button
            type="button"
            onClick={() => {
              setFbDone(false);
              setFeedbackOpen(true);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Share Feedback</span>
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="w-full flex items-center gap-3 px-2 py-1.5 rounded-lg hover:bg-white/8 transition-colors text-left cursor-pointer"
            >
              <Avatar name={user.name} src={user.avatarUrl} size="sm" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">{user.name}</p>
                <p className="text-[11px] text-slate-400 truncate">
                  {user.city} · {authMode === 'supabase' ? 'Cloud' : 'Demo Mode'}
                </p>
              </div>
            </button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              className="w-full"
              onClick={() => navigate('/auth')}
            >
              Sign In / Join
            </Button>
          )}
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 lg:pl-60 flex flex-col min-h-screen pb-16 lg:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-13 lg:h-16 bg-white/80 backdrop-blur-xl border-b border-slate-200/70 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <NavLink to="/">
                <OutsyLogo />
              </NavLink>
            </div>
            <span className="hidden lg:inline-block font-display text-base font-semibold text-[#0B132B] whitespace-nowrap">
              {pageTitle}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <select
              aria-label="Filter by city"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="hidden sm:block text-xs font-medium text-[#0B132B] bg-[#F8F9FA] border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#0B132B]"
            >
              <option value="All Cities">All Cities</option>
              {GLOBAL_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>

            {user && (
              <div className="relative">
                <button
                  type="button"
                  aria-label="Notifications"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  className="relative w-9 h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-[#0B132B] cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0B132B] text-[#A3E635] text-[10px] font-mono font-semibold flex items-center justify-center tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-40 overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#0B132B]">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkNotificationsRead}
                          className="text-xs font-medium text-[#3F6212] hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-6 text-xs text-slate-500 text-center">
                          No notifications yet. Activity updates and join requests appear here.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`px-4 py-3 text-xs ${n.isRead ? 'bg-white' : 'bg-[#F7FEE7]/60'}`}
                          >
                            <p className="font-semibold text-[#0B132B] mb-0.5">{n.title}</p>
                            <p className="text-slate-600 leading-relaxed">{n.body}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {user ? (
              <Button size="sm" variant="primary" onClick={() => navigate('/im-free')}>
                I'm Free
              </Button>
            ) : (
              <Button size="sm" variant="navy" onClick={() => navigate('/auth')}>
                Sign In
              </Button>
            )}
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1320px] w-full mx-auto">
          {children}
        </main>

        {/* Quiet Footer */}
        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 lg:px-8 py-6 mt-12">
          <div className="max-w-[1320px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
            <div className="flex items-center gap-3">
              <span className="font-display font-bold text-[#0B132B]">Outsy</span>
              <span>Make your free time count.</span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/discover')}
                className="hover:text-[#0B132B] cursor-pointer"
              >
                Discover
              </button>
              <button
                type="button"
                onClick={() => navigate('/im-free')}
                className="hover:text-[#0B132B] cursor-pointer"
              >
                I'm Free Planner
              </button>
              <button
                type="button"
                onClick={() => {
                  setFbDone(false);
                  setFeedbackOpen(true);
                }}
                className="hover:text-[#0B132B] cursor-pointer"
              >
                Feedback
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation (Compact <= 56px) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 h-14 pb-[env(safe-area-inset-bottom)] box-content bg-white/90 backdrop-blur-xl border-t border-slate-200 z-30 grid grid-cols-5"
      >
        {[
          { to: '/', label: 'Home', icon: Home },
          { to: '/discover', label: 'Discover', icon: Compass },
          { to: '/im-free', label: "I'm Free", icon: Sparkles },
          { to: '/create', label: 'Create', icon: PlusCircle },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  isActive ? 'text-[#0B132B] font-semibold' : 'text-slate-500'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500 cursor-pointer"
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Drawer for Saved, My Activities, Profile */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#0B132B]/50 flex justify-end"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-72 bg-white h-full p-5 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <OutsyLogo />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="p-1.5 rounded-lg text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="py-4 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                          isActive ? 'bg-[#EEF1F5] text-[#0B132B]' : 'text-slate-600'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <select
                aria-label="City"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2"
              >
                <option value="All Cities">All Cities</option>
                {GLOBAL_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
              {!user && (
                <Button
                  variant="primary"
                  className="w-full"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/auth');
                  }}
                >
                  Sign In / Join
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {feedbackOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0B132B]/50 flex items-center justify-center p-4"
          onClick={() => setFeedbackOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-semibold text-[#0B132B]">
                Share Feedback
              </h3>
              <button
                type="button"
                onClick={() => setFeedbackOpen(false)}
                className="p-1 text-slate-400 hover:text-[#0B132B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {fbDone ? (
              <div className="space-y-4">
                <p className="text-sm text-[#3F6212]">
                  Thank you! Your feedback was recorded for the Outsy team.
                </p>
                <Button variant="navy" onClick={() => setFeedbackOpen(false)}>
                  Close
                </Button>
              </div>
            ) : (
              <form onSubmit={onFeedbackSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">Topic</label>
                  <select
                    value={fbCategory}
                    onChange={(e) => setFbCategory(e.target.value)}
                    className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg"
                  >
                    <option>Feature idea</option>
                    <option>I'm Free recommendations</option>
                    <option>Bug report</option>
                    <option>City request</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">
                    Rating (1–5)
                  </label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setFbRating(num)}
                        className={`w-9 h-9 rounded-lg text-sm font-medium border cursor-pointer ${
                          fbRating === num
                            ? 'bg-[#0B132B] text-[#A3E635] border-[#0B132B]'
                            : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">Message</label>
                  <textarea
                    required
                    rows={3}
                    value={fbMessage}
                    onChange={(e) => setFbMessage(e.target.value)}
                    placeholder="What should we improve or build next?"
                    className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B132B]"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="secondary" onClick={() => setFeedbackOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary">
                    Submit Feedback
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
