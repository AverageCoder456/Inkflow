'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useCommandPalette } from '@/context/CommandPaletteContext';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { Search, Home, PlusCircle, LayoutDashboard, User, Moon, Sun, ArrowRight, X } from 'lucide-react';

interface SearchResult {
  _id: string;
  title: string;
  slug: string;
  summary: string;
}

export default function CommandPalette() {
  const { isOpen, setIsOpen } = useCommandPalette();
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      setQuery('');
      setResults([]);
    }
  }, [isOpen]);

  // Debounced search fetch
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&limit=5`);
        if (res.ok) {
          const data = await res.json();
          setResults(data.posts || []);
        }
      } catch (err) {
        console.error('Error fetching search results in palette:', err);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [query]);

  // Close helper
  const closePalette = () => setIsOpen(false);

  // Action dispatcher
  const handleAction = (path: string, callback?: () => void) => {
    closePalette();
    if (callback) {
      callback();
    } else {
      router.push(path);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closePalette}
          className="fixed inset-0 bg-black/60 backdrop-blur-md"
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: -20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -20 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="relative w-full max-w-2xl overflow-hidden glass-card rounded-2xl border border-white/10 shadow-[0_0_50px_rgba(0,243,255,0.15)] bg-cyber-dark/95 text-gray-100 flex flex-col"
        >
          {/* Header Search Field */}
          <div className="flex items-center px-4 border-b border-white/5 py-4">
            <Search className="w-5 h-5 text-neon-cyan shrink-0 mr-3 animate-pulse" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search posts, execute commands..."
              className="w-full bg-transparent border-0 outline-0 focus:ring-0 text-gray-100 placeholder-gray-500 text-lg"
            />
            <button
              onClick={closePalette}
              className="text-gray-500 hover:text-gray-300 p-1 rounded-lg hover:bg-white/5 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body content */}
          <div className="max-h-[350px] overflow-y-auto p-4 space-y-4 scrollbar">
            {/* Live Search Results */}
            {query.trim() && (
              <div>
                <h3 className="text-xs font-semibold text-neon-cyan tracking-wider uppercase mb-2">Search Results</h3>
                {loading && (
                  <div className="py-6 text-center text-gray-400 flex items-center justify-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-neon-cyan animate-ping" />
                    <span>Searching database...</span>
                  </div>
                )}
                {!loading && results.length === 0 && (
                  <div className="py-6 text-center text-gray-500">No matching posts found.</div>
                )}
                {!loading && results.length > 0 && (
                  <div className="space-y-2">
                    {results.map((post) => (
                      <div
                        key={post._id}
                        onClick={() => handleAction(`/posts/${post.slug}`)}
                        className="p-3 rounded-lg border border-white/5 bg-white/5 hover:bg-neon-cyan/10 hover:border-neon-cyan/30 transition-all cursor-pointer flex justify-between items-center group"
                      >
                        <div className="flex-1 min-w-0 pr-4">
                          <h4 className="font-semibold text-gray-200 group-hover:text-neon-cyan transition-colors truncate">{post.title}</h4>
                          <p className="text-xs text-gray-400 truncate mt-0.5">{post.summary}</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-gray-500 group-hover:text-neon-cyan transition-all transform group-hover:translate-x-1 shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Quick Actions / Shortcuts */}
            {!query.trim() && (
              <div>
                <h3 className="text-xs font-semibold text-neon-fuchsia tracking-wider uppercase mb-2">System Commands</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <button
                    onClick={() => handleAction('/')}
                    className="flex items-center space-x-3 p-3 rounded-xl border border-white/5 bg-white/5 hover:bg-neon-fuchsia/10 hover:border-neon-fuchsia/30 transition-all text-left text-sm group"
                  >
                    <Home className="w-5 h-5 text-neon-fuchsia shrink-0" />
                    <div className="flex-1">
                      <div className="font-medium text-gray-200 group-hover:text-neon-fuchsia transition-colors">Go to Home</div>
                      <div className="text-xs text-gray-400">View latest trending posts</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleAction(user ? '/posts/create' : '/login')}
                    className="flex items-center space-x-3 p-3 rounded-xl border border-white/5 bg-white/5 hover:bg-neon-fuchsia/10 hover:border-neon-fuchsia/30 transition-all text-left text-sm group"
                  >
                    <PlusCircle className="w-5 h-5 text-neon-fuchsia shrink-0" />
                    <div className="flex-1">
                      <div className="font-medium text-gray-200 group-hover:text-neon-fuchsia transition-colors">Write New Post</div>
                      <div className="text-xs text-gray-400">Create an article or draft</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleAction(user ? '/dashboard' : '/login')}
                    className="flex items-center space-x-3 p-3 rounded-xl border border-white/5 bg-white/5 hover:bg-neon-fuchsia/10 hover:border-neon-fuchsia/30 transition-all text-left text-sm group"
                  >
                    <LayoutDashboard className="w-5 h-5 text-neon-fuchsia shrink-0" />
                    <div className="flex-1">
                      <div className="font-medium text-gray-200 group-hover:text-neon-fuchsia transition-colors">Creator Dashboard</div>
                      <div className="text-xs text-gray-400">Analyze views, likes & write drafts</div>
                    </div>
                  </button>

                  {user && (
                    <button
                      onClick={() => handleAction(`/profile/${user.username}`)}
                      className="flex items-center space-x-3 p-3 rounded-xl border border-white/5 bg-white/5 hover:bg-neon-fuchsia/10 hover:border-neon-fuchsia/30 transition-all text-left text-sm group"
                    >
                      <User className="w-5 h-5 text-neon-fuchsia shrink-0" />
                      <div className="flex-1">
                        <div className="font-medium text-gray-200 group-hover:text-neon-fuchsia transition-colors">My Profile</div>
                        <div className="text-xs text-gray-400">View user stats and social details</div>
                      </div>
                    </button>
                  )}

                  <button
                    onClick={() => handleAction('', toggleTheme)}
                    className="flex items-center space-x-3 p-3 rounded-xl border border-white/5 bg-white/5 hover:bg-neon-fuchsia/10 hover:border-neon-fuchsia/30 transition-all text-left text-sm group"
                  >
                    {theme === 'dark' ? (
                      <>
                        <Sun className="w-5 h-5 text-neon-fuchsia shrink-0 animate-spin-slow" />
                        <div className="flex-1">
                          <div className="font-medium text-gray-200 group-hover:text-neon-fuchsia transition-colors">Switch to Light Theme</div>
                          <div className="text-xs text-gray-400">Toggle persistent light settings</div>
                        </div>
                      </>
                    ) : (
                      <>
                        <Moon className="w-5 h-5 text-neon-fuchsia shrink-0" />
                        <div className="flex-1">
                          <div className="font-medium text-gray-200 group-hover:text-neon-fuchsia transition-colors">Switch to Cyberpunk Dark</div>
                          <div className="text-xs text-gray-400">Back to the default neon grid</div>
                        </div>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Footer controls */}
          <div className="border-t border-white/5 px-4 py-3 bg-white/2 flex justify-between items-center text-xs text-gray-500">
            <div>
              Press <kbd className="px-1.5 py-0.5 bg-white/10 rounded text-gray-400 font-mono text-[10px]">ESC</kbd> to exit
            </div>
            <div>
              Search powered by Mongoose Indexes
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
