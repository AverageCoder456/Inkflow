'use client';

import React, { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import CommentSection from '@/components/CommentSection';
import { renderMarkdown, formatDate } from '@/lib/utils';
import { 
  ThumbsUp, Bookmark, Share2, Calendar, Eye, 
  Clock, ArrowLeft, Edit, Trash2, Layers 
} from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface PostDetailsType {
  _id: string;
  title: string;
  slug: string;
  content: string;
  summary: string;
  coverImage?: string;
  views: number;
  likesCount: number;
  readingTime: number;
  publishedAt?: string;
  status: 'draft' | 'published';
  category: {
    _id: string;
    name: string;
    slug: string;
  };
  author: {
    _id: string;
    username: string;
    displayName: string;
    avatar: string;
    bio: string;
  };
  tags: {
    _id: string;
    name: string;
    slug: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

export default function PostDetails({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = use(params);
  const slug = resolvedParams.slug;

  const { user } = useAuth();
  const router = useRouter();

  const [post, setPost] = useState<PostDetailsType | null>(null);
  const [liked, setLiked] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  
  const [loading, setLoading] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Fetch post details
  const fetchPostDetails = async () => {
    try {
      const res = await fetch(`/api/posts/${slug}`);
      if (!res.ok) {
        toast.error('Post not found or has been deleted.');
        router.push('/');
        return;
      }
      const data = await res.json();
      setPost(data.post);
      setLiked(data.liked);
      setBookmarked(data.bookmarked);
    } catch (err) {
      console.error('Failed to load post:', err);
      toast.error('Connection error.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPostDetails();
  }, [slug]);

  // Track page scroll progress for sticky indicator
  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        setScrollProgress((window.scrollY / totalHeight) * 100);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Toggle Like Handler
  const handleLikeToggle = async () => {
    if (!user || !post) {
      toast.error('Please sign in to like articles.');
      return;
    }
    
    // Optimistic UI update
    const previousLiked = liked;
    const previousLikesCount = post.likesCount;
    setLiked(!liked);
    setPost(prev => prev ? { ...prev, likesCount: prev.likesCount + (liked ? -1 : 1) } : null);

    try {
      const res = await fetch('/api/likes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetId: post._id,
          targetModel: 'Post',
        }),
      });

      if (!res.ok) {
        // Revert on error
        setLiked(previousLiked);
        setPost(prev => prev ? { ...prev, likesCount: previousLikesCount } : null);
        const data = await res.json();
        toast.error(data.error || 'Failed to toggle like.');
      }
    } catch (err) {
      // Revert on error
      setLiked(previousLiked);
      setPost(prev => prev ? { ...prev, likesCount: previousLikesCount } : null);
      console.error('Like toggle error:', err);
    }
  };

  // Toggle Bookmark Handler
  const handleBookmarkToggle = async () => {
    if (!user || !post) {
      toast.error('Please sign in to bookmark articles.');
      return;
    }

    setBookmarked(!bookmarked);

    try {
      const res = await fetch('/api/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId: post._id }),
      });

      if (!res.ok) {
        setBookmarked(!bookmarked);
        const data = await res.json();
        toast.error(data.error || 'Failed to bookmark.');
      } else {
        const data = await res.json();
        toast.success(data.bookmarked ? 'Saved to bookmarks!' : 'Removed from bookmarks');
      }
    } catch (err) {
      setBookmarked(!bookmarked);
      console.error('Bookmark toggle error:', err);
    }
  };

  // Share URL Handler
  const handleShareClick = () => {
    if (typeof window === 'undefined') return;
    navigator.clipboard.writeText(window.location.href);
    toast.success('Post link copied to clipboard!');
  };

  // Soft Delete Handler (Owner or Admin)
  const handleDeleteClick = async () => {
    if (!post) return;
    if (!confirm('Are you sure you want to delete this post? This action can be moderated by admins.')) return;

    try {
      const res = await fetch(`/api/posts/${post.slug}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Post deleted successfully.');
        router.push('/dashboard');
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to delete post.');
      }
    } catch (err) {
      console.error('Delete post error:', err);
      toast.error('Network error.');
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center text-xs font-mono text-gray-500">
        <span className="w-2.5 h-2.5 rounded-full bg-neon-cyan animate-ping mr-2" />
        <span>Syncing document stream...</span>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="py-20 text-center">
        <span className="text-3xl">📡</span>
        <h3 className="text-lg font-bold text-gray-300 mt-4">Static interference</h3>
        <p className="text-xs text-gray-500 mt-2">Document requested could not be retrieved from database.</p>
        <Link href="/" className="mt-6 inline-block text-neon-cyan hover:underline text-xs font-bold">
          Return to Home Feed
        </Link>
      </div>
    );
  }

  const isOwner = user && post.author._id === user.id;
  const isAdmin = user && user.role === 'admin';

  return (
    <div className="relative">
      
      {/* Sticky top Scroll Progress Indicator */}
      <div 
        className="fixed top-16 left-0 h-1 bg-gradient-to-r from-neon-fuchsia to-neon-cyan z-50 transition-all duration-75 shadow-[0_0_10px_rgba(0,243,255,0.4)]" 
        style={{ width: `${scrollProgress}%` }}
      />

      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Back navigation */}
        <div className="flex items-center justify-between">
          <Link 
            href="/"
            className="inline-flex items-center space-x-1.5 text-xs text-gray-400 hover:text-neon-cyan transition-colors font-mono"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>BACK_TO_GRID</span>
          </Link>

          {/* Owner/Admin actions */}
          {(isOwner || isAdmin) && (
            <div className="flex items-center space-x-2">
              <Link
                href={`/posts/${post.slug}/edit`}
                className="p-2 rounded-lg bg-white/5 border border-white/10 hover:border-neon-cyan/40 text-gray-300 hover:text-neon-cyan transition-colors"
                title="Edit Post"
              >
                <Edit className="w-4 h-4 shrink-0" />
              </Link>
              <button
                onClick={handleDeleteClick}
                className="p-2 rounded-lg bg-white/5 border border-white/10 hover:border-red-500/40 text-gray-300 hover:text-red-400 transition-colors"
                title="Delete Post"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
              </button>
            </div>
          )}
        </div>

        {/* Cover image banner */}
        {post.coverImage && (
          <div className="w-full aspect-video rounded-3xl overflow-hidden border border-white/10 bg-cyber-gray shadow-2xl relative">
            <img
              src={post.coverImage}
              alt={post.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Post Title Card */}
        <div className="glass-card rounded-3xl p-6 sm:p-8 border border-white/5 shadow-2xl text-left space-y-4">
          
          {/* Category */}
          <div className="flex items-center space-x-2">
            <span className="px-3 py-1 rounded-full text-[10px] font-black tracking-wider uppercase border border-neon-cyan/20 bg-neon-cyan/5 text-neon-cyan flex items-center space-x-1 font-mono">
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>{post.category.name}</span>
            </span>
            {post.status === 'draft' && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-neon-amber/20 bg-neon-amber/5 text-neon-amber font-mono uppercase">
                Draft Mode
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight">
            {post.title}
          </h1>

          <p className="text-gray-400 text-sm sm:text-base leading-relaxed border-l-2 border-white/10 pl-4 italic">
            {post.summary}
          </p>

          {/* Metadata Row */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 pt-2 border-t border-white/5 font-mono">
            <span className="flex items-center space-x-1.5">
              <Calendar className="w-4 h-4 text-gray-500 shrink-0" />
              <span>{formatDate(post.publishedAt || post.createdAt)}</span>
            </span>
            <span className="flex items-center space-x-1.5">
              <Clock className="w-4 h-4 text-gray-500 shrink-0" />
              <span>{post.readingTime} min read</span>
            </span>
            <span className="flex items-center space-x-1.5">
              <Eye className="w-4 h-4 text-gray-500 shrink-0" />
              <span>{post.views} views</span>
            </span>
          </div>

        </div>

        {/* Dynamic Markdown Content Card */}
        <div className="glass-card rounded-3xl p-6 sm:p-10 border border-white/5 shadow-2xl text-left prose max-w-none">
          <div 
            dangerouslySetInnerHTML={{ __html: renderMarkdown(post.content) }} 
          />

          {/* Tags list */}
          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-8 mt-8 border-t border-white/5">
              {post.tags.map((tag) => (
                <Link
                  key={tag._id}
                  href={`/?tag=${tag.slug}`}
                  className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 hover:border-neon-cyan/40 text-xs font-mono text-gray-400 hover:text-neon-cyan transition-colors"
                >
                  #{tag.name}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Social interactions sticky toolbar */}
        <div className="flex items-center justify-between p-4 rounded-2xl glass-card border border-white/10 shadow-lg max-w-sm mx-auto">
          <button
            onClick={handleLikeToggle}
            className={`flex items-center space-x-1.5 text-xs font-bold font-mono px-4 py-2 rounded-xl transition-all ${liked ? 'text-neon-fuchsia bg-neon-fuchsia/10' : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'}`}
          >
            <ThumbsUp className={`w-4 h-4 shrink-0 ${liked ? 'fill-current' : ''}`} />
            <span>{post.likesCount} Likes</span>
          </button>

          <button
            onClick={handleBookmarkToggle}
            className={`flex items-center space-x-1.5 text-xs font-bold font-mono px-4 py-2 rounded-xl transition-all ${bookmarked ? 'text-neon-cyan bg-neon-cyan/10' : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'}`}
          >
            <Bookmark className={`w-4 h-4 shrink-0 ${bookmarked ? 'fill-current' : ''}`} />
            <span>{bookmarked ? 'Saved' : 'Save'}</span>
          </button>

          <button
            onClick={handleShareClick}
            className="flex items-center space-x-1.5 text-xs font-bold font-mono px-4 py-2 rounded-xl text-gray-400 hover:text-gray-200 hover:bg-white/5 transition-all"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>Share</span>
          </button>
        </div>

        {/* Author Panel Card */}
        <div className="glass-card rounded-3xl p-6 border border-white/5 text-left flex flex-col sm:flex-row items-center sm:items-start gap-4">
          <img
            src={post.author.avatar}
            alt={post.author.username}
            className="w-16 h-16 rounded-full border border-neon-cyan/30 shrink-0 bg-cyber-gray shadow-md"
          />
          <div className="space-y-1 w-full text-center sm:text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <Link href={`/profile/${post.author.username}`} className="text-base font-bold text-gray-100 hover:text-neon-cyan transition-colors">
                {post.author.displayName}
              </Link>
              <span className="text-[10px] text-gray-500 font-mono">@{post.author.username} // AUTHOR</span>
            </div>
            <p className="text-gray-400 text-xs leading-relaxed">
              {post.author.bio || 'This creator hasn\'t uploaded a description file to their profile yet.'}
            </p>
            <Link 
              href={`/profile/${post.author.username}`}
              className="inline-block text-xs font-bold text-neon-cyan hover:underline pt-2"
            >
              Access Writer Interface
            </Link>
          </div>
        </div>

        {/* Threaded Nested Comments Section */}
        <CommentSection postId={post._id} />

      </div>

    </div>
  );
}
