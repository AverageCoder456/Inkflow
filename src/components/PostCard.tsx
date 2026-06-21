'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Eye, ThumbsUp, Clock, Calendar, ArrowUpRight } from 'lucide-react';

interface PostCardProps {
  post: {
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
  };
}

export default function PostCard({ post }: PostCardProps) {
  const formattedDate = post.publishedAt 
    ? new Date(post.publishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    : 'Draft';

  // Cyberpunk category accent classes
  const getCategoryColor = (slug: string) => {
    switch (slug) {
      case 'artificial-intelligence':
        return 'text-neon-cyan border-neon-cyan/20 bg-neon-cyan/5';
      case 'cyberpunk-and-future':
        return 'text-neon-fuchsia border-neon-fuchsia/20 bg-neon-fuchsia/5';
      case 'web-development':
        return 'text-neon-green border-neon-green/20 bg-neon-green/5';
      case 'digital-design':
        return 'text-neon-purple border-neon-purple/20 bg-neon-purple/5';
      default:
        return 'text-gray-400 border-gray-400/20 bg-gray-400/5';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.4 }}
      className="glass-card overflow-hidden rounded-2xl flex flex-col h-full group"
    >
      {/* Thumbnail cover */}
      <Link href={`/posts/${post.slug}`} className="block overflow-hidden relative aspect-video bg-cyber-gray shrink-0">
        <div className="absolute inset-0 bg-gradient-to-t from-cyber-bg/80 via-transparent to-transparent z-10 opacity-60 group-hover:opacity-20 transition-opacity" />
        {post.coverImage ? (
          <img
            src={post.coverImage}
            alt={post.title}
            className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500 ease-out"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-white/2 text-gray-500 text-sm font-mono">
            [No Cover Image]
          </div>
        )}
      </Link>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Category */}
          <div className="flex items-center justify-between mb-3.5">
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase border ${getCategoryColor(post.category.slug)}`}>
              {post.category.name}
            </span>
            <span className="text-[10px] text-gray-500 flex items-center space-x-1 font-mono">
              <Clock className="w-3 h-3" />
              <span>{post.readingTime} min read</span>
            </span>
          </div>

          {/* Title */}
          <Link href={`/posts/${post.slug}`} className="block group/title">
            <h3 className="text-lg font-bold text-gray-100 group-hover/title:text-neon-cyan transition-colors leading-snug line-clamp-2">
              {post.title}
            </h3>
          </Link>

          {/* Summary */}
          <p className="text-gray-400 text-xs mt-2 line-clamp-3 leading-relaxed">
            {post.summary}
          </p>
        </div>

        {/* Card Footer */}
        <div className="border-t border-white/5 pt-4 mt-4 flex items-center justify-between">
          {/* Author */}
          <Link href={`/profile/${post.author.username}`} className="flex items-center space-x-2 group/author">
            <img
              src={post.author.avatar}
              alt={post.author.username}
              className="w-7 h-7 rounded-full border border-white/10 bg-cyber-gray shrink-0 group-hover/author:border-neon-cyan transition-colors"
            />
            <div className="text-left min-w-0">
              <span className="block text-xs font-semibold text-gray-300 group-hover/author:text-neon-cyan transition-colors truncate">
                {post.author.displayName}
              </span>
              <span className="block text-[9px] text-gray-500 font-mono">
                @{post.author.username}
              </span>
            </div>
          </Link>

          {/* Metrics */}
          <div className="flex items-center space-x-3 text-[10px] text-gray-500 font-mono">
            <span className="flex items-center space-x-1">
              <Eye className="w-3.5 h-3.5 text-gray-500" />
              <span>{post.views}</span>
            </span>
            <span className="flex items-center space-x-1">
              <ThumbsUp className="w-3.5 h-3.5 text-gray-500" />
              <span>{post.likesCount}</span>
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
