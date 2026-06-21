'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useCommandPalette } from '@/context/CommandPaletteContext';
import { 
  Bell, Sun, Moon, Search, LogOut, LayoutDashboard, 
  User as UserIcon, PlusCircle, Shield, CheckCheck, Menu, X 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface NotificationItem {
  _id: string;
  sender: {
    username: string;
    displayName: string;
    avatar: string;
  };
  type: 'like' | 'comment' | 'reply';
  post?: {
    title: string;
    slug: string;
  } | null;
  comment?: {
    content: string;
  } | null;
  isRead: boolean;
  createdAt: string;
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toggle: toggleCommandPalette } = useCommandPalette();
  const router = useRouter();

  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifMenuRef = useRef<HTMLDivElement>(null);

  // Fetch notifications if logged in
  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll notifications every 30 seconds for live updates
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [user]);

  // Click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserDropdownOpen(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(target)) {
        setNotifDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUserDropdownOpen(false);
    router.push('/');
  };

  return (
    <nav className="sticky top-0 z-40 w-full border-b border-white/5 bg-cyber-bg/85 backdrop-blur-md transition-colors duration-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          
          {/* Logo */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-2">
              <span className="bg-gradient-to-r from-neon-fuchsia via-neon-purple to-neon-cyan bg-clip-text text-xl font-black tracking-wider text-transparent neon-glow-fuchsia animate-pulse">
                INKFLOW AI
              </span>
            </Link>
          </div>

          {/* Desktop Nav Items */}
          <div className="hidden md:flex items-center space-x-6">
            <Link href="/" className="text-sm font-medium text-gray-300 hover:text-neon-cyan transition-colors">
              Home
            </Link>
            {user && (
              <>
                <Link href="/posts/create" className="text-sm font-medium text-gray-300 hover:text-neon-cyan transition-colors flex items-center space-x-1">
                  <PlusCircle className="w-4 h-4 text-neon-fuchsia" />
                  <span>Write</span>
                </Link>
                <Link href="/dashboard" className="text-sm font-medium text-gray-300 hover:text-neon-cyan transition-colors flex items-center space-x-1">
                  <LayoutDashboard className="w-4 h-4 text-neon-cyan" />
                  <span>Dashboard</span>
                </Link>
                {user.role === 'admin' && (
                  <Link href="/admin" className="text-sm font-medium text-gray-300 hover:text-neon-cyan transition-colors flex items-center space-x-1">
                    <Shield className="w-4 h-4 text-neon-green" />
                    <span>Admin</span>
                  </Link>
                )}
              </>
            )}

            {/* Ctrl+K Search Badge */}
            <button
              onClick={toggleCommandPalette}
              className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-neon-cyan/40 hover:bg-white/10 transition-all text-xs text-gray-400 text-left shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search...</span>
              <kbd className="hidden lg:inline px-1 bg-white/15 rounded text-[10px] font-mono">Ctrl+K</kbd>
            </button>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-full hover:bg-white/5 text-gray-400 hover:text-neon-cyan transition-colors"
              title={theme === 'dark' ? 'Toggle Light Mode' : 'Toggle Cyberpunk Dark'}
            >
              {theme === 'dark' ? <Sun className="w-5 h-5 animate-spin-slow text-neon-cyan" /> : <Moon className="w-5 h-5 text-neon-fuchsia" />}
            </button>

            {/* Auth section */}
            {user ? (
              <div className="flex items-center space-x-4">
                
                {/* Notifications Tray */}
                <div className="relative" ref={notifMenuRef}>
                  <button
                    onClick={() => {
                      setNotifDropdownOpen(!notifDropdownOpen);
                      setUserDropdownOpen(false);
                    }}
                    className="p-2 rounded-full hover:bg-white/5 text-gray-400 hover:text-neon-cyan transition-colors relative"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-neon-fuchsia opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-neon-fuchsia"></span>
                      </span>
                    )}
                  </button>

                  <AnimatePresence>
                    {notifDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-white/10 bg-cyber-dark/95 backdrop-blur-xl shadow-2xl"
                      >
                        <div className="flex items-center justify-between border-b border-white/5 px-4 py-3 bg-white/2">
                          <span className="text-xs font-semibold text-gray-300">Notifications</span>
                          {unreadCount > 0 && (
                            <button
                              onClick={handleMarkAllRead}
                              className="text-[10px] text-neon-cyan hover:underline flex items-center space-x-1"
                            >
                              <CheckCheck className="w-3.5 h-3.5" />
                              <span>Mark all read</span>
                            </button>
                          )}
                        </div>

                        <div className="max-h-64 overflow-y-auto divide-y divide-white/5 scrollbar">
                          {notifications.length === 0 ? (
                            <div className="py-8 text-center text-xs text-gray-500">No alerts yet.</div>
                          ) : (
                            notifications.map((notif) => (
                              <div
                                key={notif._id}
                                className={`px-4 py-3 text-xs transition-colors hover:bg-white/5 ${!notif.isRead ? 'bg-neon-cyan/5 border-l-2 border-neon-cyan' : ''}`}
                              >
                                <div className="flex items-start space-x-2">
                                  <img
                                    src={notif.sender.avatar}
                                    alt={notif.sender.username}
                                    className="w-8 h-8 rounded-full border border-white/10 shrink-0 bg-cyber-gray"
                                  />
                                  <div className="flex-1 min-w-0">
                                    <p className="text-gray-200">
                                      <span className="font-semibold text-neon-cyan">{notif.sender.displayName}</span>{' '}
                                      {notif.type === 'like' && 'liked your post'}
                                      {notif.type === 'comment' && 'commented on your post'}
                                      {notif.type === 'reply' && 'replied to your comment'}
                                    </p>
                                    {notif.post && (
                                      <Link
                                        href={`/posts/${notif.post.slug}`}
                                        onClick={() => setNotifDropdownOpen(false)}
                                        className="font-medium text-gray-400 hover:text-neon-cyan transition-colors truncate block mt-0.5"
                                      >
                                        "{notif.post.title}"
                                      </Link>
                                    )}
                                    <span className="text-[10px] text-gray-500 block mt-1">
                                      {new Date(notif.createdAt).toLocaleDateString(undefined, {
                                        month: 'short',
                                        day: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      })}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Profile Dropdown */}
                <div className="relative" ref={userMenuRef}>
                  <button
                    onClick={() => {
                      setUserDropdownOpen(!userDropdownOpen);
                      setNotifDropdownOpen(false);
                    }}
                    className="flex items-center space-x-2 focus:outline-none"
                  >
                    <img
                      src={user.avatar}
                      alt={user.username}
                      className="w-9 h-9 rounded-full border border-neon-cyan/50 shadow-[0_0_10px_rgba(0,243,255,0.2)] bg-cyber-gray"
                    />
                  </button>

                  <AnimatePresence>
                    {userDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-white/10 bg-cyber-dark/95 backdrop-blur-xl shadow-2xl py-1 text-sm text-gray-300"
                      >
                        <div className="px-4 py-2.5 border-b border-white/5 bg-white/2">
                          <p className="font-semibold text-gray-100 truncate">{user.displayName}</p>
                          <p className="text-xs text-gray-500 truncate mt-0.5">@{user.username}</p>
                          {user.readingStreak.current > 0 && (
                            <div className="inline-flex items-center px-1.5 py-0.5 rounded bg-neon-amber/10 border border-neon-amber/20 text-neon-amber text-[10px] font-bold mt-1.5">
                              🔥 {user.readingStreak.current} Day Streak
                            </div>
                          )}
                        </div>

                        <Link
                          href={`/profile/${user.username}`}
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center space-x-2 px-4 py-2 hover:bg-white/5 text-gray-300 hover:text-neon-cyan transition-colors"
                        >
                          <UserIcon className="w-4 h-4 text-neon-cyan" />
                          <span>My Profile</span>
                        </Link>
                        
                        <Link
                          href="/dashboard"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center space-x-2 px-4 py-2 hover:bg-white/5 text-gray-300 hover:text-neon-cyan transition-colors"
                        >
                          <LayoutDashboard className="w-4 h-4 text-neon-cyan" />
                          <span>Dashboard</span>
                        </Link>

                        {user.role === 'admin' && (
                          <Link
                            href="/admin"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center space-x-2 px-4 py-2 hover:bg-white/5 text-gray-300 hover:text-neon-cyan transition-colors"
                          >
                            <Shield className="w-4 h-4 text-neon-green" />
                            <span>Admin Center</span>
                          </Link>
                        )}

                        <button
                          onClick={handleLogout}
                          className="flex w-full items-center space-x-2 px-4 py-2 hover:bg-white/5 text-red-400 hover:text-red-300 transition-colors border-t border-white/5"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Sign Out</span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  href="/login"
                  className="px-4 py-1.5 rounded-lg text-sm font-medium text-gray-300 hover:text-neon-cyan border border-transparent hover:border-neon-cyan/20 transition-all"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-1.5 rounded-lg text-sm font-semibold bg-gradient-to-r from-neon-fuchsia to-neon-purple text-white shadow-[0_0_15px_rgba(255,0,127,0.3)] hover:shadow-[0_0_25px_rgba(255,0,127,0.5)] transition-all hover:scale-102"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center space-x-4">
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-full hover:bg-white/5 text-gray-400 hover:text-neon-cyan transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-neon-cyan" /> : <Moon className="w-4 h-4 text-neon-fuchsia" />}
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-gray-400 hover:text-gray-100 focus:outline-none"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t border-white/5 bg-cyber-dark/95 backdrop-blur-xl px-4 py-3 space-y-3 flex flex-col"
          >
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                toggleCommandPalette();
              }}
              className="flex w-full items-center justify-between px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-gray-300 text-sm"
            >
              <div className="flex items-center space-x-2">
                <Search className="w-4 h-4 text-neon-cyan" />
                <span>Search tags & articles</span>
              </div>
              <span className="text-[10px] font-mono opacity-50">Ctrl+K</span>
            </button>

            <Link href="/" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg text-gray-300 hover:bg-white/5 hover:text-neon-cyan block text-sm">
              Home
            </Link>

            {user ? (
              <>
                <Link href="/posts/create" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg text-gray-300 hover:bg-white/5 hover:text-neon-cyan block text-sm">
                  Write Post
                </Link>
                <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg text-gray-300 hover:bg-white/5 hover:text-neon-cyan block text-sm">
                  Creator Dashboard
                </Link>
                {user.role === 'admin' && (
                  <Link href="/admin" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg text-gray-300 hover:bg-white/5 hover:text-neon-cyan block text-sm">
                    Admin Center
                  </Link>
                )}
                <Link href={`/profile/${user.username}`} onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg text-gray-300 hover:bg-white/5 hover:text-neon-cyan block text-sm border-t border-white/5 pt-3">
                  My Profile
                </Link>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="flex w-full items-center space-x-2 px-3 py-2 rounded-lg text-red-400 hover:bg-white/5 text-left text-sm"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <div className="flex flex-col space-y-2 pt-3 border-t border-white/5">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center px-4 py-2 rounded-lg text-sm font-medium text-gray-300 hover:bg-white/5"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-neon-fuchsia to-neon-purple text-white shadow-lg"
                >
                  Get Started
                </Link>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
