'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Lock, User as UserIcon, Terminal, ArrowRight, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';

export default function Login() {
  const { user, login, loading } = useAuth();
  const router = useRouter();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (!loading && user) {
      router.push('/dashboard');
    }
  }, [user, loading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) return;

    setSubmitting(true);
    const success = await login(identifier, password);
    setSubmitting(false);

    if (success) {
      router.push('/dashboard');
    }
  };

  if (loading || user) {
    return (
      <div className="flex h-[60vh] items-center justify-center text-xs font-mono text-gray-500">
        <span className="w-2.5 h-2.5 rounded-full bg-neon-cyan animate-ping mr-2" />
        <span>Authenticating session details...</span>
      </div>
    );
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-8">
      
      {/* Glow card wrapper */}
      <div className="w-full max-w-md glass-card rounded-3xl p-8 border border-white/10 shadow-[0_0_40px_rgba(255,0,127,0.1)] relative overflow-hidden text-left">
        
        {/* Decorative corner flash */}
        <div className="absolute top-0 right-0 w-24 h-24 bg-neon-fuchsia/5 blur-xl rounded-full" />
        
        {/* Terminal Header */}
        <div className="flex items-center space-x-1.5 text-neon-fuchsia text-[10px] font-bold uppercase tracking-wider mb-6 font-mono">
          <Terminal className="w-3.5 h-3.5" />
          <span>Security // Port_Login</span>
        </div>

        {/* Heading */}
        <h2 className="text-2xl font-black text-white mb-2">Welcome Back</h2>
        <p className="text-xs text-gray-400 mb-8 leading-relaxed">
          Log into your creator deck to compile drafts and verify alerts.
        </p>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email/Username */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono">Username or Email</label>
            <div className="relative">
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="neo_matrix or neo@inkflow.ai"
                required
                className="w-full text-xs p-3.5 pl-10 rounded-xl bg-cyber-dark border border-white/10 text-gray-300 focus:outline-none focus:border-neon-cyan/50"
              />
              <UserIcon className="w-4 h-4 text-gray-600 absolute left-3.5 top-3.5 shrink-0" />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full text-xs p-3.5 pl-10 pr-10 rounded-xl bg-cyber-dark border border-white/10 text-gray-300 focus:outline-none focus:border-neon-cyan/50"
              />
              <Lock className="w-4 h-4 text-gray-600 absolute left-3.5 top-3.5 shrink-0" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3.5 text-gray-500 hover:text-gray-300"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Remember me option */}
          <div className="flex items-center justify-between text-xs pt-1.5">
            <label className="flex items-center space-x-2 text-gray-400 font-medium select-none cursor-pointer">
              <input
                type="checkbox"
                className="rounded bg-cyber-dark border-white/15 text-neon-cyan focus:ring-0"
              />
              <span>Remember this console</span>
            </label>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center space-x-2 py-3 rounded-xl font-bold bg-gradient-to-r from-neon-fuchsia to-neon-purple text-white shadow-[0_0_15px_rgba(255,0,127,0.2)] hover:shadow-[0_0_25px_rgba(255,0,127,0.4)] transition-all hover:scale-102 mt-6 cursor-pointer disabled:opacity-50"
          >
            {submitting ? (
              <span>Decrypting key...</span>
            ) : (
              <>
                <span>Access Creator Deck</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <p className="text-center text-xs text-gray-500 mt-8">
          Not registered?{' '}
          <Link href="/register" className="text-neon-cyan hover:underline font-bold">
            Establish new identity
          </Link>
        </p>

      </div>

    </div>
  );
}
