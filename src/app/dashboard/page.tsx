'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { 
  LayoutDashboard, BookOpen, Edit, FileText, Eye, ThumbsUp, 
  MessageSquare, PlusCircle, User, Flame, Trash2, ArrowUpRight, Database 
} from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface StatsType {
  totalPosts: number;
  draftsCount: number;
  publishedCount: number;
  viewsReceived: number;
  likesReceived: number;
  commentsReceived: number;
}

interface ActivityType {
  _id: string;
  title: string;
  slug: string;
  status: 'draft' | 'published';
  views: number;
  likesCount: number;
  category: {
    name: string;
  };
  createdAt: string;
}

export default function Dashboard() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const router = useRouter();

  const [stats, setStats] = useState<StatsType | null>(null);
  const [posts, setPosts] = useState<ActivityType[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [activeTab, setActiveTab] = useState<'published' | 'draft'>('published');

  // Auth Redirect check
  useEffect(() => {
    if (!authLoading && !user) {
      toast.error('Authentication required to access dashboard.');
      router.push('/login');
    }
  }, [user, authLoading, router]);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch('/api/analytics');
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        setPosts(data.recentActivity || []);
      }
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  // Seed DB Trigger
  const handleSeedDatabase = async () => {
    if (!confirm('This will purge the database and create default users, 35+ posts, and nested comments. Proceed?')) return;
    setSeeding(true);
    const toastId = toast.loading('Resetting and seeding network data...');
    try {
      const res = await fetch('/api/seed');
      if (res.ok) {
        toast.success('Database seeded successfully!', { id: toastId });
        await fetchDashboardData();
        await refreshUser();
      } else {
        toast.error('Database seeding failed.', { id: toastId });
      }
    } catch (err) {
      console.error('Failed to seed database:', err);
      toast.error('Connection error.', { id: toastId });
    } finally {
      setSeeding(false);
    }
  };

  // Soft delete post handler
  const handleDeletePost = async (slug: string) => {
    if (!confirm('Are you sure you want to delete this post? (Soft deletion will be applied)')) return;
    try {
      const res = await fetch(`/api/posts/${slug}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Post deleted successfully.');
        setPosts(prev => prev.filter(p => p.slug !== slug));
        // Refresh counts
        fetchDashboardData();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to delete post.');
      }
    } catch (err) {
      console.error('Delete post dashboard error:', err);
    }
  };

  if (authLoading || loading || !user) {
    return (
      <div className="flex h-[60vh] items-center justify-center text-xs font-mono text-gray-500">
        <span className="w-2.5 h-2.5 rounded-full bg-neon-cyan animate-ping mr-2" />
        <span>Syncing creator console...</span>
      </div>
    );
  }

  const filteredPosts = posts.filter(p => p.status === activeTab);

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      
      {/* Header Dashboard title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div className="text-left">
          <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center space-x-2">
            <LayoutDashboard className="w-6 h-6 text-neon-cyan shrink-0 animate-pulse" />
            <span>Creator Deck Console</span>
          </h1>
          <p className="text-xs text-gray-400 mt-1 font-mono uppercase">
            Ident: {user.displayName} (role: {user.role})
          </p>
        </div>

        {/* Action toolbar */}
        <div className="flex items-center space-x-3 text-xs shrink-0">
          {/* Seed database helper button */}
          <button
            onClick={handleSeedDatabase}
            disabled={seeding}
            className="px-4 py-2 rounded-xl bg-neon-green/10 border border-neon-green/20 hover:bg-neon-green/20 text-neon-green font-bold transition-all flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
            title="Purge & Seed sample data for testing"
          >
            <Database className="w-4 h-4 shrink-0" />
            <span>Seed Demo Data</span>
          </button>

          <Link
            href="/posts/create"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-neon-fuchsia to-neon-purple text-white shadow-[0_0_15px_rgba(255,0,127,0.2)] hover:shadow-[0_0_25px_rgba(255,0,127,0.4)] font-bold transition-all flex items-center space-x-1.5 cursor-pointer hover:scale-102"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            <span>Create Article</span>
          </Link>
        </div>
      </div>

      {/* Streak Alert widget */}
      {user.readingStreak.current > 0 && (
        <div className="glass-card rounded-2xl p-5 border border-neon-amber/20 bg-neon-amber/5 flex items-center justify-between shadow-[0_0_15px_rgba(255,170,0,0.05)] text-left">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-neon-amber/10 border border-neon-amber/20 text-neon-amber shrink-0 animate-bounce">
              <Flame className="w-6 h-6 fill-current" />
            </div>
            <div>
              <h3 className="font-bold text-gray-200">Nice reading streak!</h3>
              <p className="text-xs text-gray-400 mt-0.5">You have opened and read articles {user.readingStreak.current} days in a row.</p>
            </div>
          </div>
          <span className="text-2xl font-black text-neon-amber font-mono shrink-0 pr-4">🔥 {user.readingStreak.current}</span>
        </div>
      )}

      {/* Creator stats grid */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          
          <div className="glass-card rounded-2xl p-4 border border-white/5 text-center md:text-left">
            <span className="text-[9px] font-bold uppercase tracking-wider text-gray-500 font-mono block">Published</span>
            <div className="flex items-center justify-center md:justify-start space-x-2 mt-1">
              <BookOpen className="w-4.5 h-4.5 text-neon-cyan shrink-0" />
              <span className="text-xl font-black text-white">{stats.publishedCount}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4 border border-white/5 text-center md:text-left">
            <span className="text-[9px] font-bold uppercase tracking-wider text-gray-500 font-mono block">Drafts</span>
            <div className="flex items-center justify-center md:justify-start space-x-2 mt-1">
              <FileText className="w-4.5 h-4.5 text-neon-purple shrink-0" />
              <span className="text-xl font-black text-white">{stats.draftsCount}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4 border border-white/5 text-center md:text-left">
            <span className="text-[9px] font-bold uppercase tracking-wider text-gray-500 font-mono block">Total Posts</span>
            <div className="flex items-center justify-center md:justify-start space-x-2 mt-1">
              <BookOpen className="w-4.5 h-4.5 text-neon-cyan shrink-0" />
              <span className="text-xl font-black text-white">{stats.totalPosts}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4 border border-white/5 text-center md:text-left">
            <span className="text-[9px] font-bold uppercase tracking-wider text-gray-500 font-mono block">Post Views</span>
            <div className="flex items-center justify-center md:justify-start space-x-2 mt-1">
              <Eye className="w-4.5 h-4.5 text-neon-cyan shrink-0" />
              <span className="text-xl font-black text-white">{stats.viewsReceived}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4 border border-white/5 text-center md:text-left">
            <span className="text-[9px] font-bold uppercase tracking-wider text-gray-500 font-mono block">Likes Got</span>
            <div className="flex items-center justify-center md:justify-start space-x-2 mt-1">
              <ThumbsUp className="w-4.5 h-4.5 text-neon-fuchsia shrink-0" />
              <span className="text-xl font-black text-white">{stats.likesReceived}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4 border border-white/5 text-center md:text-left">
            <span className="text-[9px] font-bold uppercase tracking-wider text-gray-500 font-mono block">Comments</span>
            <div className="flex items-center justify-center md:justify-start space-x-2 mt-1">
              <MessageSquare className="w-4.5 h-4.5 text-neon-purple shrink-0" />
              <span className="text-xl font-black text-white">{stats.commentsReceived}</span>
            </div>
          </div>

        </div>
      )}

      {/* Main deck structure: Articles lists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Span: Posts list */}
        <div className="lg:col-span-2 glass-card rounded-3xl p-6 border border-white/5 text-left">
          
          <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-4">
            {/* Tabs */}
            <div className="flex items-center space-x-2 text-xs font-bold font-mono">
              <button
                onClick={() => setActiveTab('published')}
                className={`px-3 py-1.5 rounded-lg border transition-all ${activeTab === 'published' ? 'bg-neon-cyan/20 border-neon-cyan/35 text-neon-cyan' : 'bg-white/2 border-white/5 text-gray-500 hover:text-gray-300'}`}
              >
                Published ({posts.filter(p => p.status === 'published').length})
              </button>
              <button
                onClick={() => setActiveTab('draft')}
                className={`px-3 py-1.5 rounded-lg border transition-all ${activeTab === 'draft' ? 'bg-neon-purple/20 border-neon-purple/35 text-neon-purple' : 'bg-white/2 border-white/5 text-gray-500 hover:text-gray-300'}`}
              >
                Drafts ({posts.filter(p => p.status === 'draft').length})
              </button>
            </div>
            <span className="text-[10px] text-gray-500 font-mono">Recent Activity</span>
          </div>

          {/* List items */}
          {filteredPosts.length === 0 ? (
            <div className="py-20 text-center text-xs text-gray-500">
              No {activeTab} posts found. Click "Create Article" to write one!
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPosts.map((post) => (
                <div 
                  key={post._id}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-white/5 bg-white/1 hover:bg-white/3 hover:border-white/10 transition-all gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-gray-400 border border-white/5">
                        {post.category.name}
                      </span>
                    </div>
                    <Link
                      href={post.status === 'published' ? `/posts/${post.slug}` : `/posts/${post.slug}/edit`}
                      className="font-bold text-sm text-gray-200 hover:text-neon-cyan transition-colors truncate block"
                    >
                      {post.title}
                    </Link>
                    <span className="text-[9px] text-gray-500 font-mono block mt-0.5">
                      Last edited: {new Date(post.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Right metrics + actions */}
                  <div className="flex items-center space-x-4 shrink-0">
                    {post.status === 'published' && (
                      <div className="hidden sm:flex items-center space-x-3 text-[10px] text-gray-500 font-mono">
                        <span className="flex items-center space-x-1">
                          <Eye className="w-3.5 h-3.5" />
                          <span>{post.views}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span>{post.likesCount}</span>
                        </span>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center space-x-1">
                      <Link
                        href={`/posts/${post.slug}/edit`}
                        className="p-2 rounded-lg bg-white/5 border border-white/10 hover:border-neon-cyan/40 text-gray-400 hover:text-neon-cyan transition-colors"
                        title="Edit Article"
                      >
                        <Edit className="w-3.5 h-3.5 shrink-0" />
                      </Link>
                      <button
                        onClick={() => handleDeletePost(post.slug)}
                        className="p-2 rounded-lg bg-white/5 border border-white/10 hover:border-red-500/40 text-gray-400 hover:text-red-400 transition-colors"
                        title="Delete Article"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    </div>
                  </div>

                </div>
              ))}
            </div>
          )}

        </div>

        {/* Right Span: Quick actions card */}
        <div className="lg:col-span-1 glass-card rounded-3xl p-6 border border-white/5 text-left h-fit space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neon-cyan font-mono flex items-center space-x-1.5 mb-2">
            <LayoutDashboard className="w-4 h-4 text-neon-cyan shrink-0" />
            <span>Console Commands</span>
          </h3>

          <div className="flex flex-col space-y-2">
            <Link
              href="/posts/create"
              className="flex items-center justify-between p-3 rounded-xl border border-white/5 bg-white/2 hover:bg-neon-cyan/10 hover:border-neon-cyan/30 text-xs font-bold transition-all group"
            >
              <div className="flex items-center space-x-2">
                <PlusCircle className="w-4.5 h-4.5 text-neon-cyan" />
                <span className="text-gray-300 group-hover:text-neon-cyan transition-colors">Write Post</span>
              </div>
              <ArrowUpRight className="w-4 h-4 text-gray-500 group-hover:text-neon-cyan transition-colors" />
            </Link>

            <Link
              href={`/profile/${user.username}`}
              className="flex items-center justify-between p-3 rounded-xl border border-white/5 bg-white/2 hover:bg-neon-cyan/10 hover:border-neon-cyan/30 text-xs font-bold transition-all group"
            >
              <div className="flex items-center space-x-2">
                <User className="w-4.5 h-4.5 text-neon-cyan" />
                <span className="text-gray-300 group-hover:text-neon-cyan transition-colors">Public Profile</span>
              </div>
              <ArrowUpRight className="w-4 h-4 text-gray-500 group-hover:text-neon-cyan transition-colors" />
            </Link>

            {user.role === 'admin' && (
              <Link
                href="/admin"
                className="flex items-center justify-between p-3 rounded-xl border border-white/5 bg-white/2 hover:bg-neon-green/10 hover:border-neon-green/30 text-xs font-bold transition-all group"
              >
                <div className="flex items-center space-x-2">
                  <LayoutDashboard className="w-4.5 h-4.5 text-neon-green" />
                  <span className="text-gray-300 group-hover:text-neon-green transition-colors">Admin Panel</span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-gray-500 group-hover:text-neon-green transition-colors" />
              </Link>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
