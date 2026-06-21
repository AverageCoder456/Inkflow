'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Editor from '@/components/Editor';
import toast from 'react-hot-toast';

export default function CreatePost() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  // Auth Redirect check
  useEffect(() => {
    if (!loading && !user) {
      toast.error('You must log in to write posts.');
      router.push('/login');
    }
  }, [user, loading, router]);

  const handleSubmit = async (postData: any) => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(postData),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to create post.');
        return;
      }

      toast.success(postData.status === 'published' ? 'Post published!' : 'Draft saved!');
      
      if (postData.status === 'published') {
        router.push(`/posts/${data.post.slug}`);
      } else {
        router.push('/dashboard');
      }
    } catch (err) {
      console.error('Failed to create post:', err);
      toast.error('Network error.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="flex h-[60vh] items-center justify-center text-xs font-mono text-gray-500">
        <span className="w-2.5 h-2.5 rounded-full bg-neon-cyan animate-ping mr-2" />
        <span>Verifying network credentials...</span>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto py-6">
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-white/5 shadow-2xl">
        <Editor onSubmit={handleSubmit} loading={submitting} />
      </div>
    </div>
  );
}
