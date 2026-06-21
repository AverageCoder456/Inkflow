'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { Terminal, Zap, ArrowRight } from 'lucide-react';

export default function HeroSection() {
  const { user } = useAuth();

  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/5 bg-gradient-to-br from-cyber-dark via-cyber-bg to-cyber-dark py-16 px-6 sm:px-12 text-center shadow-2xl mb-10">
      
      {/* Absolute decorative neon spots */}
      <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-neon-cyan/10 blur-[100px] animate-pulse" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-neon-fuchsia/10 blur-[100px] animate-pulse" />

      {/* Hero Content */}
      <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center">
        
        {/* Terminal Badge */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full border border-neon-cyan/20 bg-neon-cyan/5 text-neon-cyan text-xs font-mono font-semibold uppercase tracking-wider mb-6 shadow-[0_0_10px_rgba(0,243,255,0.05)]"
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>v2.0.26 // NETWORK_ONLINE</span>
        </motion.div>

        {/* Heading */}
        <motion.h1
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-4xl sm:text-6xl font-black tracking-tight leading-none mb-6"
        >
          Where Ideas Flow Into{' '}
          <span className="bg-gradient-to-r from-neon-fuchsia via-neon-purple to-neon-cyan bg-clip-text text-transparent neon-glow-cyan">
            Silicon & Ink
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-gray-400 text-sm sm:text-lg max-w-xl leading-relaxed mb-10"
        >
          Welcome to InkFlow AI. A next-generation blogging platform styled for developers, cyberpunks, and digital creators. Read. Write. Compile thoughts.
        </motion.p>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 w-full sm:w-auto"
        >
          <Link
            href={user ? '/posts/create' : '/register'}
            className="flex items-center justify-center space-x-2 px-8 py-3 rounded-xl font-bold bg-gradient-to-r from-neon-fuchsia to-neon-purple text-white shadow-[0_0_20px_rgba(255,0,127,0.3)] hover:shadow-[0_0_30px_rgba(255,0,127,0.5)] transition-all hover:scale-102 shrink-0 group"
          >
            <Zap className="w-4 h-4 fill-current text-white shrink-0 group-hover:scale-110 transition-transform" />
            <span>{user ? 'Start Writing' : 'Join the Network'}</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>

          <a
            href="#explore"
            className="flex items-center justify-center px-8 py-3 rounded-xl font-bold bg-white/5 border border-white/10 hover:border-neon-cyan/40 hover:bg-white/10 text-gray-300 hover:text-neon-cyan transition-all text-sm shrink-0"
          >
            Explore Feed
          </a>
        </motion.div>

      </div>
    </div>
  );
}
