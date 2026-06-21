'use client';

import React, { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Editor from '@/components/Editor';
import toast from 'react-hot-toast';

export default function EditPost({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = use(params);
  const slug = resolvedParams.slug;
  
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  
  const [post, setPost] = useState<any>(null);
  const [fetchingPost, setFetchingPost] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Fetch post details on load
  useEffect(() => {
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
      } catch (err) {
        console.error('Failed to load post for editing:', err);
        toast.error('Failed to fetch post details.');
      } finally {
        setFetchingPost(false);
      }
    };

    fetchPostDetails();
  }, [slug, router]);

  // Authorization check
  useEffect(() => {
    if (!authLoading && !user) {
      toast.error('You must log in to edit posts.');
      router.push('/login');
    }
  }, [user, authLoading, router]);

  // Check if owner or admin
  useEffect(() => {
    if (post && user) {
      const isOwner = post.author?._id === user.id || post.author === user.id;
      const isAdmin = user.role === 'admin';
      if (!isOwner && !isAdmin) {
        toast.error('You are not authorized to edit this post.');
        router.push('/');
      }
    }
  }, [post, user, router]);

  const handleSubmit = async (postData: any) => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/posts/${slug}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(postData),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to update post.');
        return;
      }

      toast.success(postData.status === 'published' ? 'Post published!' : 'Draft updated!');
      router.push(`/posts/${data.post.slug}`);
    } catch (err) {
      console.error('Failed to update post:', err);
      toast.error('Network error.');
    } finally {
      setSubmitting(false);
    }
  };

  const isAuthorOrAdmin = post && user && (post.author?._id === user.id || post.author === user.id || user.role === 'admin');

  if (authLoading || fetchingPost || !isAuthorOrAdmin) {
    return (
      <div className="flex h-[60vh] items-center justify-center text-xs font-mono text-gray-500">
        <span className="w-2.5 h-2.5 rounded-full bg-neon-cyan animate-ping mr-2" />
        <span>Loading secure editor files...</span>
      </div>
    );
  }

  // Map post structure to editor format
  const initialEditorData = {
    _id: post._id,
    title: post.title,
    content: post.content,
    summary: post.summary,
    coverImage: post.coverImage,
    category: post.category?._id || post.category,
    tags: post.tags?.map((t: any) => t.name || t) || [],
    status: post.status,
  };

  return (
    <div className="max-w-6xl mx-auto py-6">
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-white/5 shadow-2xl">
        <Editor initialData={initialEditorData} onSubmit={handleSubmit} loading={submitting} />
      </div>
    </div>
  );
}
