'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Lock, User as UserIcon, Mail, Terminal, ArrowRight, BookOpen, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';

export default function Register() {
  const { user, register, loading } = useAuth();
  const router = useRouter();

  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bio, setBio] = useState('');
  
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
    if (!username.trim() || !displayName.trim() || !email.trim() || !password.trim()) return;

    setSubmitting(true);
    const success = await register({
      username: username.toLowerCase().trim(),
      displayName: displayName.trim(),
      email: email.toLowerCase().trim(),
      password,
      bio: bio.trim(),
    });
    setSubmitting(false);

    if (success) {
      router.push('/dashboard');
    }
  };

  if (loading || user) {
    return (
      <div className="flex h-[60vh] items-center justify-center text-xs font-mono text-gray-500">
        <span className="w-2.5 h-2.5 rounded-full bg-neon-cyan animate-ping mr-2" />
        <span>Establishing terminal credentials...</span>
      </div>
    );
  }

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-8">
      
      {/* Glow card wrapper */}
      <div className="w-full max-w-lg glass-card rounded-3xl p-8 border border-white/10 shadow-[0_0_40px_rgba(0,243,255,0.08)] relative overflow-hidden text-left">
        
        {/* Decorative corner flash */}
        <div className="absolute top-0 right-0 w-24 h-24 bg-neon-cyan/5 blur-xl rounded-full" />
        
        {/* Terminal Header */}
        <div className="flex items-center space-x-1.5 text-neon-cyan text-[10px] font-bold uppercase tracking-wider mb-6 font-mono">
          <Terminal className="w-3.5 h-3.5" />
          <span>Security // Register_Console</span>
        </div>

        {/* Heading */}
        <h2 className="text-2xl font-black text-white mb-2">Establish Identity</h2>
        <p className="text-xs text-gray-400 mb-8 leading-relaxed">
          Create an account on the grid to write and bookmark posts.
        </p>

        {/* Register Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Username */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono">Username</label>
              <div className="relative">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="cyber_punker"
                  required
                  pattern="^[a-zA-Z0-9_]{3,15}$"
                  title="Username must be 3-15 alphanumeric characters or underscores only."
                  className="w-full text-xs p-3.5 pl-10 rounded-xl bg-cyber-dark border border-white/10 text-gray-300 focus:outline-none focus:border-neon-cyan/50"
                />
                <UserIcon className="w-4 h-4 text-gray-600 absolute left-3.5 top-3.5 shrink-0" />
              </div>
            </div>

            {/* Display Name */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono">Display Name</label>
              <div className="relative">
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Johnny Mnemonic"
                  required
                  className="w-full text-xs p-3.5 pl-10 rounded-xl bg-cyber-dark border border-white/10 text-gray-300 focus:outline-none focus:border-neon-cyan/50"
                />
                <UserIcon className="w-4 h-4 text-gray-600 absolute left-3.5 top-3.5 shrink-0" />
              </div>
            </div>
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono">Email Address</label>
            <div className="relative">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="johnny@mnemonic.com"
                required
                className="w-full text-xs p-3.5 pl-10 rounded-xl bg-cyber-dark border border-white/10 text-gray-300 focus:outline-none focus:border-neon-cyan/50"
              />
              <Mail className="w-4 h-4 text-gray-600 absolute left-3.5 top-3.5 shrink-0" />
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
                placeholder="Minimum 6 characters"
                required
                minLength={6}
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

          {/* Biography */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono">Short Biography</label>
            <div className="relative">
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your role on the network..."
                className="w-full text-xs p-3.5 pl-10 rounded-xl bg-cyber-dark border border-white/10 text-gray-300 focus:outline-none focus:border-neon-cyan/50"
                rows={2}
              />
              <BookOpen className="w-4 h-4 text-gray-600 absolute left-3.5 top-3.5 shrink-0" />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center space-x-2 py-3 rounded-xl font-bold bg-gradient-to-r from-neon-cyan to-neon-purple text-white shadow-[0_0_15px_rgba(0,243,255,0.2)] hover:shadow-[0_0_25px_rgba(0,243,255,0.4)] transition-all hover:scale-102 mt-6 cursor-pointer disabled:opacity-50"
          >
            {submitting ? (
              <span>Compiling identity files...</span>
            ) : (
              <>
                <span>Commit Identity</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <p className="text-center text-xs text-gray-500 mt-8">
          Already registered?{' '}
          <Link href="/login" className="text-neon-cyan hover:underline font-bold">
            Sign In with existing key
          </Link>
        </p>

      </div>

    </div>
  );
}
