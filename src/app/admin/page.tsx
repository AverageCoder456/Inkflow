'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { formatDate } from '@/lib/utils';
import { 
  Shield, Users, BookOpen, MessageSquare, ThumbsUp, 
  UserX, UserCheck, Trash2, Eye, LayoutDashboard, Terminal 
} from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface GlobalStatsType {
  totalUsers: number;
  totalPosts: number;
  totalComments: number;
  totalLikes: number;
}

interface UserListItem {
  _id: string;
  username: string;
  email: string;
  displayName: string;
  avatar: string;
  role: 'user' | 'admin';
  isSuspended: boolean;
  createdAt: string;
}

interface PostListItem {
  _id: string;
  title: string;
  slug: string;
  status: 'draft' | 'published';
  views: number;
  likesCount: number;
  category: {
    name: string;
  };
  author: {
    username: string;
    displayName: string;
  };
  createdAt: string;
}

export default function AdminPanel() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [globalStats, setGlobalStats] = useState<GlobalStatsType | null>(null);
  const [usersList, setUsersList] = useState<UserListItem[]>([]);
  const [postsList, setPostsList] = useState<PostListItem[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'analytics' | 'users' | 'posts'>('analytics');

  // Verify Admin authorization on load
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        toast.error('Authentication required.');
        router.push('/login');
      } else if (user.role !== 'admin') {
        toast.error('Access denied. Administrator credentials required.');
        router.push('/dashboard');
      }
    }
  }, [user, authLoading, router]);

  const fetchAdminData = async () => {
    try {
      const [analyticsRes, usersRes] = await Promise.all([
        fetch('/api/analytics'),
        fetch('/api/users')
      ]);

      if (analyticsRes.ok) {
        const aData = await analyticsRes.json();
        setGlobalStats(aData.stats);
        setPostsList(aData.recentPosts || []);
      }
      if (usersRes.ok) {
        const uData = await usersRes.json();
        setUsersList(uData.users || []);
      }
    } catch (err) {
      console.error('Error fetching admin data:', err);
      toast.error('Failed to load administrative logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role === 'admin') {
      fetchAdminData();
    }
  }, [user]);

  // Toggle user suspension (Admin command)
  const handleToggleSuspend = async (userId: string, currentSuspension: boolean) => {
    const actionStr = currentSuspension ? 'activate' : 'suspend';
    if (!confirm(`Are you sure you want to ${actionStr} this user?`)) return;

    try {
      const res = await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          suspend: !currentSuspension,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to update user status.');
        return;
      }

      toast.success(data.message);
      // Update local state
      setUsersList((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, isSuspended: !currentSuspension } : u))
      );
    } catch (err) {
      console.error('Suspend user error:', err);
    }
  };

  // Delete post (Admin moderator command)
  const handleDeletePost = async (slug: string) => {
    if (!confirm('Are you sure you want to delete this post? Soft deletion will apply.')) return;

    try {
      const res = await fetch(`/api/posts/${slug}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Post deleted successfully.');
        setPostsList((prev) => prev.filter((p) => p.slug !== slug));
        // Refresh counts
        fetchAdminData();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to delete post.');
      }
    } catch (err) {
      console.error('Admin delete post error:', err);
    }
  };

  if (authLoading || loading || !user || user.role !== 'admin') {
    return (
      <div className="flex h-[60vh] items-center justify-center text-xs font-mono text-gray-500">
        <span className="w-2.5 h-2.5 rounded-full bg-neon-cyan animate-ping mr-2" />
        <span>Authorizing administrator profile...</span>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      
      {/* Title */}
      <div className="text-left border-b border-white/5 pb-4">
        <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center space-x-2">
          <Shield className="w-6 h-6 text-neon-green shrink-0 animate-pulse" />
          <span>Core Administrator Center</span>
        </h1>
        <p className="text-xs text-gray-400 mt-1 font-mono uppercase">
          SysAdmin: {user.displayName} (active session)
        </p>
      </div>

      {/* Tabs selector */}
      <div className="flex items-center space-x-1.5 bg-cyber-dark p-1 rounded-xl border border-white/5 text-xs font-bold font-mono text-left w-fit">
        <button
          onClick={() => setActiveTab('analytics')}
          className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'analytics' ? 'bg-neon-green/20 border border-neon-green/20 text-neon-green' : 'text-gray-400 hover:text-gray-200'}`}
        >
          System Analytics
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'users' ? 'bg-neon-cyan/20 border border-neon-cyan/20 text-neon-cyan' : 'text-gray-400 hover:text-gray-200'}`}
        >
          User Management ({usersList.length})
        </button>
        <button
          onClick={() => setActiveTab('posts')}
          className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'posts' ? 'bg-neon-fuchsia/20 border border-neon-fuchsia/20 text-neon-fuchsia' : 'text-gray-400 hover:text-gray-200'}`}
        >
          Post Moderation
        </button>
      </div>

      {/* Tab Deck Panels */}
      {activeTab === 'analytics' && globalStats && (
        <div className="space-y-6">
          {/* Global count panels */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            
            <div className="glass-card rounded-2xl p-5 border border-white/5 text-left">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono block">Registered Users</span>
              <div className="flex items-center space-x-2.5 mt-1.5">
                <Users className="w-5 h-5 text-neon-cyan shrink-0" />
                <span className="text-2xl font-black text-white">{globalStats.totalUsers}</span>
              </div>
            </div>

            <div className="glass-card rounded-2xl p-5 border border-white/5 text-left">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono block">Total Articles</span>
              <div className="flex items-center space-x-2.5 mt-1.5">
                <BookOpen className="w-5 h-5 text-neon-fuchsia shrink-0" />
                <span className="text-2xl font-black text-white">{globalStats.totalPosts}</span>
              </div>
            </div>

            <div className="glass-card rounded-2xl p-5 border border-white/5 text-left">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono block">Total Comments</span>
              <div className="flex items-center space-x-2.5 mt-1.5">
                <MessageSquare className="w-5 h-5 text-neon-purple shrink-0" />
                <span className="text-2xl font-black text-white">{globalStats.totalComments}</span>
              </div>
            </div>

            <div className="glass-card rounded-2xl p-5 border border-white/5 text-left">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono block">Social Likes Cast</span>
              <div className="flex items-center space-x-2.5 mt-1.5">
                <ThumbsUp className="w-5 h-5 text-neon-green shrink-0" />
                <span className="text-2xl font-black text-white">{globalStats.totalLikes}</span>
              </div>
            </div>

          </div>

          {/* Quick Logs overview layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-left">
            {/* Recent Signups */}
            <div className="glass-card rounded-3xl p-6 border border-white/5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neon-cyan font-mono flex items-center space-x-1.5 mb-4">
                <Terminal className="w-4.5 h-4.5 text-neon-cyan shrink-0 animate-pulse" />
                <span>Recent Signup Stream</span>
              </h3>
              
              <div className="divide-y divide-white/5 space-y-3">
                {usersList.slice(0, 5).map(u => (
                  <div key={u._id} className="flex items-center justify-between pt-3 first:pt-0">
                    <div className="flex items-center space-x-3">
                      <img src={u.avatar} alt={u.username} className="w-8 h-8 rounded-full border border-white/10 shrink-0 bg-cyber-gray" />
                      <div>
                        <span className="text-xs font-bold text-gray-200 block">{u.displayName}</span>
                        <span className="text-[10px] text-gray-500 font-mono block">@{u.username}</span>
                      </div>
                    </div>
                    <span className="text-[10px] text-gray-500 font-mono">{new Date(u.createdAt).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Articles */}
            <div className="glass-card rounded-3xl p-6 border border-white/5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neon-fuchsia font-mono flex items-center space-x-1.5 mb-4">
                <Terminal className="w-4.5 h-4.5 text-neon-fuchsia shrink-0 animate-pulse" />
                <span>Recent Moderation Logs</span>
              </h3>
              
              <div className="divide-y divide-white/5 space-y-3">
                {postsList.slice(0, 5).map(p => (
                  <div key={p._id} className="flex items-center justify-between pt-3 first:pt-0">
                    <div className="min-w-0 flex-1 pr-4">
                      <span className="text-xs font-bold text-gray-200 truncate block">{p.title}</span>
                      <span className="text-[10px] text-gray-500 font-mono block">By @{p.author.username}</span>
                    </div>
                    <span className="text-[10px] text-gray-500 font-mono shrink-0">{new Date(p.createdAt).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="glass-card rounded-3xl p-6 border border-white/5 text-left overflow-x-auto">
          <table className="w-full text-xs text-gray-300">
            <thead>
              <tr className="border-b border-white/10 text-gray-500 font-mono uppercase text-[10px]">
                <th className="pb-3 text-left">User Profile</th>
                <th className="pb-3 text-left">Email Address</th>
                <th className="pb-3 text-center">Role</th>
                <th className="pb-3 text-center">Registration</th>
                <th className="pb-3 text-center">Account Status</th>
                <th className="pb-3 text-right">Moderator Commands</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {usersList.map((u) => (
                <tr key={u._id} className="hover:bg-white/2 transition-colors">
                  <td className="py-3">
                    <div className="flex items-center space-x-2.5">
                      <img src={u.avatar} alt={u.username} className="w-8 h-8 rounded-full border border-white/10 bg-cyber-gray shrink-0" />
                      <div>
                        <span className="font-bold text-gray-200 block">{u.displayName}</span>
                        <span className="text-[10px] text-gray-500 font-mono block">@{u.username}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 font-mono">{u.email}</td>
                  <td className="py-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold font-mono border ${u.role === 'admin' ? 'border-neon-green/30 bg-neon-green/10 text-neon-green' : 'border-white/10 text-gray-500'}`}>
                      {u.role.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3 text-center font-mono">{formatDate(u.createdAt)}</td>
                  <td className="py-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold font-mono border ${u.isSuspended ? 'border-red-500/30 bg-red-500/10 text-red-400' : 'border-neon-cyan/30 bg-neon-cyan/10 text-neon-cyan'}`}>
                      {u.isSuspended ? 'SUSPENDED' : 'ACTIVE'}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    {u.role !== 'admin' && (
                      <button
                        onClick={() => handleToggleSuspend(u._id, u.isSuspended)}
                        className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-bold flex items-center space-x-1 ml-auto cursor-pointer transition-all ${u.isSuspended ? 'bg-neon-cyan/10 border-neon-cyan/30 text-neon-cyan hover:bg-neon-cyan/25' : 'bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/25'}`}
                      >
                        {u.isSuspended ? (
                          <>
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Activate</span>
                          </>
                        ) : (
                          <>
                            <UserX className="w-3.5 h-3.5" />
                            <span>Suspend</span>
                          </>
                        )}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'posts' && (
        <div className="glass-card rounded-3xl p-6 border border-white/5 text-left overflow-x-auto">
          <table className="w-full text-xs text-gray-300">
            <thead>
              <tr className="border-b border-white/10 text-gray-500 font-mono uppercase text-[10px]">
                <th className="pb-3 text-left">Article Title</th>
                <th className="pb-3 text-left">Author</th>
                <th className="pb-3 text-center">Category</th>
                <th className="pb-3 text-center">Status</th>
                <th className="pb-3 text-center font-mono">Views</th>
                <th className="pb-3 text-center font-mono">Likes</th>
                <th className="pb-3 text-right">Moderate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {postsList.map((post) => (
                <tr key={post._id} className="hover:bg-white/2 transition-colors">
                  <td className="py-3 pr-4 max-w-xs truncate">
                    <Link href={`/posts/${post.slug}`} className="font-bold text-gray-200 hover:text-neon-cyan transition-colors">
                      {post.title}
                    </Link>
                  </td>
                  <td className="py-3 font-mono">@{post.author.username}</td>
                  <td className="py-3 text-center">
                    <span className="px-1.5 py-0.5 rounded bg-white/5 text-gray-400 border border-white/5 font-mono text-[9px]">
                      {post.category?.name || 'Uncategorized'}
                    </span>
                  </td>
                  <td className="py-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold font-mono border ${post.status === 'published' ? 'border-neon-cyan/20 bg-neon-cyan/5 text-neon-cyan' : 'border-neon-purple/20 bg-neon-purple/5 text-neon-purple'}`}>
                      {post.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3 text-center font-mono">{post.views}</td>
                  <td className="py-3 text-center font-mono">{post.likesCount}</td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => handleDeletePost(post.slug)}
                      className="p-1.5 rounded bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/25 transition-all cursor-pointer ml-auto flex items-center"
                      title="Soft delete post"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

    </div>
  );
}
