'use client';

import React, { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import PostCard from '@/components/PostCard';
import { formatDate } from '@/lib/utils';
import { 
  User as UserIcon, Calendar, BookOpen, MessageSquare, 
  Flame, Globe, ArrowLeft 
} from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface UserProfileType {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  bio: string;
  createdAt: string;
  socialLinks?: {
    twitter?: string;
    github?: string;
    website?: string;
    linkedin?: string;
  };
  readingStreak: {
    current: number;
    lastReadDate: string | null;
  };
}

interface StatsType {
  totalPosts: number;
  totalComments: number;
}

interface PostType {
  _id: string;
  title: string;
  slug: string;
  summary: string;
  coverImage?: string;
  views: number;
  likesCount: number;
  readingTime: number;
  publishedAt?: string;
  category: {
    name: string;
    slug: string;
  };
  author: {
    username: string;
    displayName: string;
    avatar: string;
  };
}

export default function UserProfile({ params }: { params: Promise<{ username: string }> }) {
  const resolvedParams = use(params);
  const username = resolvedParams.username;

  const router = useRouter();
  const [profile, setProfile] = useState<UserProfileType | null>(null);
  const [stats, setStats] = useState<StatsType | null>(null);
  const [posts, setPosts] = useState<PostType[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [postsLoading, setPostsLoading] = useState(true);

  // Fetch profile metadata
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch(`/api/users/${username}`);
        if (!res.ok) {
          const data = await res.json();
          toast.error(data.error || 'User profile not found.');
          router.push('/');
          return;
        }
        const data = await res.json();
        setProfile(data.user);
        setStats(data.stats);
      } catch (err) {
        console.error('Error loading user profile:', err);
        toast.error('Failed to load profile.');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [username, router]);

  // Fetch author posts
  useEffect(() => {
    const fetchAuthorPosts = async () => {
      try {
        const res = await fetch(`/api/posts?author=${username}&limit=10`);
        if (res.ok) {
          const data = await res.json();
          setPosts(data.posts || []);
        }
      } catch (err) {
        console.error('Error loading user posts:', err);
      } finally {
        setPostsLoading(false);
      }
    };
    fetchAuthorPosts();
  }, [username]);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center text-xs font-mono text-gray-500">
        <span className="w-2.5 h-2.5 rounded-full bg-neon-cyan animate-ping mr-2" />
        <span>Loading profile files...</span>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="py-20 text-center">
        <span className="text-3xl">📡</span>
        <h3 className="text-lg font-bold text-gray-300 mt-4">Static interference</h3>
        <p className="text-xs text-gray-500 mt-2">Requested identity cannot be found in the database.</p>
        <Link href="/" className="mt-6 inline-block text-neon-cyan hover:underline text-xs font-bold">
          Return to Grid Feed
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header Back navigation */}
      <div className="text-left">
        <Link 
          href="/"
          className="inline-flex items-center space-x-1.5 text-xs text-gray-400 hover:text-neon-cyan transition-colors font-mono"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>RETURN_TO_GRID</span>
        </Link>
      </div>

      {/* Profile Card */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-white/5 shadow-2xl relative overflow-hidden flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-6">
        
        {/* Glowing background */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-neon-cyan/5 blur-3xl rounded-full" />

        {/* Avatar */}
        <img
          src={profile.avatar}
          alt={profile.username}
          className="w-24 h-24 rounded-full border border-neon-cyan/40 shrink-0 bg-cyber-gray shadow-md"
        />

        <div className="space-y-4 w-full">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">{profile.displayName}</h1>
            <span className="text-xs text-gray-500 font-mono block mt-0.5">@{profile.username}</span>
          </div>

          <p className="text-gray-400 text-sm leading-relaxed max-w-2xl">
            {profile.bio || 'This user is keeping their biography files encrypted.'}
          </p>

          {/* Social links */}
          {profile.socialLinks && (
            <div className="flex flex-wrap justify-center sm:justify-start gap-4 text-gray-400">
              {profile.socialLinks.website && (
                <a href={profile.socialLinks.website} target="_blank" rel="noreferrer" className="hover:text-neon-cyan transition-colors" title="Website">
                  <Globe className="w-4.5 h-4.5" />
                </a>
              )}
              {profile.socialLinks.twitter && (
                <a href={profile.socialLinks.twitter} target="_blank" rel="noreferrer" className="hover:text-neon-cyan transition-colors" title="Twitter">
                  <svg className="w-4.5 h-4.5 fill-current" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                  </svg>
                </a>
              )}
              {profile.socialLinks.github && (
                <a href={profile.socialLinks.github} target="_blank" rel="noreferrer" className="hover:text-neon-cyan transition-colors" title="Github">
                  <svg className="w-4.5 h-4.5 fill-current" viewBox="0 0 24 24">
                    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0012 2z"/>
                  </svg>
                </a>
              )}
              {profile.socialLinks.linkedin && (
                <a href={profile.socialLinks.linkedin} target="_blank" rel="noreferrer" className="hover:text-neon-cyan transition-colors" title="Linkedin">
                  <svg className="w-4.5 h-4.5 fill-current" viewBox="0 0 24 24">
                    <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.779-1.75-1.75s.784-1.75 1.75-1.75 1.75.779 1.75 1.75-.784 1.75-1.75 1.75zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
                  </svg>
                </a>
              )}
            </div>
          )}

          {/* User metadata row */}
          <div className="flex flex-wrap justify-center sm:justify-start gap-4 sm:gap-6 text-xs text-gray-500 font-mono border-t border-white/5 pt-4">
            <span className="flex items-center space-x-1.5">
              <Calendar className="w-4 h-4 text-gray-500 shrink-0" />
              <span>Joined {formatDate(profile.createdAt)}</span>
            </span>
            {profile.readingStreak.current > 0 && (
              <span className="flex items-center space-x-1.5 text-neon-amber font-bold">
                <Flame className="w-4 h-4 text-neon-amber shrink-0 animate-pulse" />
                <span>🔥 {profile.readingStreak.current} Day Streak</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Grid Stats */}
      {stats && (
        <div className="grid grid-cols-2 gap-4">
          <div className="glass-card rounded-2xl p-4 border border-white/5 text-center sm:text-left">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono block">Published Articles</span>
            <div className="flex items-center justify-center sm:justify-start space-x-2 mt-1">
              <BookOpen className="w-5 h-5 text-neon-cyan shrink-0" />
              <span className="text-2xl font-black text-white">{stats.totalPosts}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4 border border-white/5 text-center sm:text-left">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono block">Comments Made</span>
            <div className="flex items-center justify-center sm:justify-start space-x-2 mt-1">
              <MessageSquare className="w-5 h-5 text-neon-fuchsia shrink-0" />
              <span className="text-2xl font-black text-white">{stats.totalComments}</span>
            </div>
          </div>
        </div>
      )}

      {/* Author published posts */}
      <div className="space-y-6 text-left">
        <h2 className="text-xl font-black text-white flex items-center space-x-2">
          <BookOpen className="w-5 h-5 text-neon-cyan shrink-0" />
          <span>Stream Log Entries</span>
        </h2>

        {postsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[1, 2].map((i) => (
              <div key={i} className="glass-card rounded-2xl p-5 border border-white/5 h-[350px] animate-pulse" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-white/10 rounded-2xl bg-white/1 text-xs text-gray-500">
            No published posts found from this creator.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {posts.map((post) => (
              <PostCard key={post._id} post={post} />
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
