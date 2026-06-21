'use client';

import React, { useState, useEffect, useRef } from 'react';
import HeroSection from '@/components/HeroSection';
import PostCard from '@/components/PostCard';
import QuoteWidget from '@/components/QuoteWidget';
import { Search, Flame, Clock, Eye, ThumbsUp, Sparkles, Filter, ChevronRight, UserCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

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
    bio: string;
  };
}

interface TagType {
  _id: string;
  name: string;
  slug: string;
}

interface CategoryType {
  _id: string;
  name: string;
  slug: string;
  description: string;
}

export default function Home() {
  const [posts, setPosts] = useState<PostType[]>([]);
  const [tags, setTags] = useState<TagType[]>([]);
  const [categories, setCategories] = useState<CategoryType[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  // Filtering & Sorting State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('trending'); // Default sorted by engagement score

  // Fetch initial tags & categories
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [tagsRes, catsRes] = await Promise.all([
          fetch('/api/tags'),
          fetch('/api/categories')
        ]);
        if (tagsRes.ok) {
          const tData = await tagsRes.json();
          setTags(tData.tags || []);
        }
        if (catsRes.ok) {
          const cData = await catsRes.json();
          setCategories(cData.categories || []);
        }
      } catch (err) {
        console.error('Error fetching sidebar data:', err);
      }
    };
    fetchData();
  }, []);

  // Fetch posts handler
  const fetchPosts = async (currentPage: number, append = false) => {
    if (currentPage === 1) setLoading(true);
    else setLoadingMore(true);

    try {
      let url = `/api/posts?page=${currentPage}&limit=6&sort=${sortBy}`;
      
      if (selectedCategory) url += `&category=${selectedCategory}`;
      if (selectedTag) url += `&tag=${selectedTag}`;
      if (searchQuery.trim()) url += `&q=${encodeURIComponent(searchQuery)}`;

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (append) {
          setPosts((prev) => [...prev, ...(data.posts || [])]);
        } else {
          setPosts(data.posts || []);
        }
        setTotalPages(data.totalPages || 1);
      }
    } catch (err) {
      console.error('Error fetching posts:', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  // Re-fetch posts on filter/sort changes
  useEffect(() => {
    setPage(1);
    fetchPosts(1, false);
  }, [selectedCategory, selectedTag, sortBy]);

  // Handle load more
  const handleLoadMore = () => {
    if (page < totalPages) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchPosts(nextPage, true);
    }
  };

  // Handle Search Input submit
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchPosts(1, false);
  };

  const handleClearFilters = () => {
    setSelectedCategory(null);
    setSelectedTag(null);
    setSearchQuery('');
  };

  return (
    <div className="space-y-6">
      
      {/* Visual glowing hero header */}
      <HeroSection />

      {/* Grid Canvas */}
      <div id="explore" className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Post Feed */}
        <div className="lg:col-span-2 space-y-6 text-left">
          
          {/* Controls Bar (Filter chips, Sort selector) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
            
            {/* Filter tags header */}
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500 font-mono flex items-center space-x-1">
                <Filter className="w-3.5 h-3.5 text-neon-cyan shrink-0" />
                <span>Filter Stream:</span>
              </span>
              
              {/* Category selected info */}
              {(selectedCategory || selectedTag || searchQuery) ? (
                <button
                  onClick={handleClearFilters}
                  className="px-2 py-0.5 rounded text-[10px] bg-red-500/10 border border-red-500/30 text-red-400 font-bold hover:bg-red-500/20 transition-all cursor-pointer"
                >
                  Clear Filters [X]
                </button>
              ) : (
                <span className="text-[10px] text-gray-500 font-mono uppercase font-bold">All Frequencies</span>
              )}
            </div>

            {/* Sort selectors */}
            <div className="flex items-center space-x-1.5 bg-cyber-dark p-0.5 rounded-lg border border-white/5 text-xs font-bold font-mono">
              <button
                onClick={() => setSortBy('trending')}
                className={`px-3 py-1.5 rounded-md flex items-center space-x-1 transition-all ${sortBy === 'trending' ? 'bg-neon-fuchsia/20 text-neon-fuchsia border border-neon-fuchsia/20' : 'text-gray-400 hover:text-gray-200'}`}
                title="Sort by dynamic engagement algorithm"
              >
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span>Trending</span>
              </button>

              <button
                onClick={() => setSortBy('newest')}
                className={`px-3 py-1.5 rounded-md flex items-center space-x-1 transition-all ${sortBy === 'newest' ? 'bg-neon-cyan/20 text-neon-cyan border border-neon-cyan/20' : 'text-gray-400 hover:text-gray-200'}`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>Newest</span>
              </button>

              <button
                onClick={() => setSortBy('views')}
                className={`px-3 py-1.5 rounded-md flex items-center space-x-1 transition-all ${sortBy === 'views' ? 'bg-neon-purple/20 text-neon-purple border border-neon-purple/20' : 'text-gray-400 hover:text-gray-200'}`}
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>Popular</span>
              </button>
            </div>

          </div>

          {/* Search bar inside feed */}
          <form onSubmit={handleSearchSubmit} className="relative w-full">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by keywords, tags, title content..."
              className="w-full text-sm p-3.5 pl-11 rounded-2xl bg-cyber-dark border border-white/5 focus:border-neon-cyan/40 focus:ring-0 outline-none text-gray-200"
            />
            <Search className="w-4 h-4 text-gray-500 absolute left-4 top-4 shrink-0" />
            {searchQuery.trim() && (
              <button
                type="submit"
                className="absolute right-3 top-2.5 px-3 py-1.5 rounded-xl bg-neon-cyan/20 border border-neon-cyan/30 text-neon-cyan text-xs font-bold"
              >
                Search
              </button>
            )}
          </form>

          {/* Post Feed listing */}
          {loading ? (
            // Skeleton Loader Cards
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="glass-card rounded-2xl p-5 border border-white/5 h-[350px] animate-pulse space-y-4">
                  <div className="w-full h-40 bg-white/5 rounded-xl" />
                  <div className="h-4 bg-white/5 rounded w-1/4" />
                  <div className="h-4 bg-white/5 rounded w-3/4" />
                  <div className="h-3 bg-white/5 rounded w-5/6" />
                  <div className="flex items-center space-x-3 pt-4">
                    <div className="w-8 h-8 rounded-full bg-white/5" />
                    <div className="h-3 bg-white/5 rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="py-20 text-center border border-dashed border-white/10 rounded-2xl bg-white/1">
              <span className="text-3xl">📡</span>
              <h3 className="text-lg font-bold text-gray-300 mt-3">Static interference detected</h3>
              <p className="text-xs text-gray-500 max-w-xs mx-auto mt-2 leading-relaxed">
                No published posts matched your search filters. Try searching another frequency or clear filters.
              </p>
              <button
                onClick={handleClearFilters}
                className="mt-6 px-4 py-2 rounded-xl bg-neon-cyan/20 border border-neon-cyan/30 text-neon-cyan text-xs font-bold hover:bg-neon-cyan/35 transition-all"
              >
                Reset Search Filters
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {posts.map((post) => (
                  <PostCard key={post._id} post={post} />
                ))}
              </div>

              {/* Load More Button */}
              {page < totalPages && (
                <div className="flex justify-center pt-4">
                  <button
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="px-6 py-3 rounded-xl border border-neon-cyan/30 text-neon-cyan bg-neon-cyan/5 font-bold hover:bg-neon-cyan/20 hover:shadow-[0_0_15px_rgba(0,243,255,0.2)] transition-all flex items-center space-x-2 shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loadingMore ? (
                      <>
                        <span className="w-3.5 h-3.5 rounded-full border-2 border-neon-cyan border-t-transparent animate-spin shrink-0" />
                        <span>Syncing Data Stream...</span>
                      </>
                    ) : (
                      <span>Load More Log Entries</span>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Right Column: Sidebar */}
        <div className="space-y-6 text-left">
          
          {/* Quote Widget */}
          <QuoteWidget />

          {/* Featured Creator Card */}
          <div className="glass-card rounded-2xl p-5 border border-white/5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-20 h-20 bg-neon-cyan/5 blur-xl rounded-full" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-neon-cyan font-mono flex items-center space-x-1.5 mb-4">
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>Creator Profile Spotlight</span>
            </h4>
            <div className="flex items-start space-x-3.5">
              <img
                src="https://api.dicebear.com/7.x/pixel-art/svg?seed=neo"
                alt="Featured author"
                className="w-12 h-12 rounded-full border border-neon-cyan/30 shrink-0 bg-cyber-gray"
              />
              <div className="min-w-0">
                <Link href="/profile/neo_admin" className="font-bold text-gray-200 hover:text-neon-cyan transition-colors text-sm">
                  Neo Matrix
                </Link>
                <span className="text-[10px] text-gray-500 font-mono block">@neo_admin // System Admin</span>
                <p className="text-gray-400 text-xs mt-2 leading-relaxed line-clamp-3">
                  Chief Architect of the InkFlow AI engine. Exploring cryptography, neural systems, and responsive web design on Windows.
                </p>
                <Link
                  href="/profile/neo_admin"
                  className="inline-flex items-center text-[10px] text-neon-cyan font-bold hover:underline mt-3"
                >
                  <span>Access Profile Files</span>
                  <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Categories card list */}
          <div className="glass-card rounded-2xl p-5 border border-white/5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-neon-purple font-mono flex items-center space-x-1.5 mb-4">
              <Sparkles className="w-4 h-4 text-neon-purple shrink-0" />
              <span>Category Networks</span>
            </h4>
            <div className="space-y-2">
              {categories.map((cat) => (
                <button
                  key={cat._id}
                  onClick={() => setSelectedCategory(selectedCategory === cat.slug ? null : cat.slug)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition-all text-left ${selectedCategory === cat.slug ? 'bg-neon-purple/10 border-neon-purple/40 text-neon-purple' : 'bg-white/2 border-white/5 text-gray-400 hover:border-white/10 hover:text-gray-200'}`}
                >
                  <span className="truncate">{cat.name}</span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Popular Tag Clouds */}
          <div className="glass-card rounded-2xl p-5 border border-white/5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-neon-fuchsia font-mono flex items-center space-x-1.5 mb-4">
              <Flame className="w-4 h-4 text-neon-fuchsia shrink-0" />
              <span>Popular Keywords</span>
            </h4>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <button
                  key={tag._id}
                  onClick={() => setSelectedTag(selectedTag === tag.slug ? null : tag.slug)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-mono transition-all ${selectedTag === tag.slug ? 'bg-neon-fuchsia/10 border-neon-fuchsia/40 text-neon-fuchsia' : 'bg-white/2 border-white/5 text-gray-400 hover:border-white/10 hover:text-gray-200'}`}
                >
                  #{tag.name}
                </button>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
