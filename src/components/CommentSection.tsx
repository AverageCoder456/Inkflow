'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { MessageSquare, ThumbsUp, Send, Edit2, Trash2, CornerDownRight, X, ChevronDown, ChevronUp } from 'lucide-react';
import toast from 'react-hot-toast';

interface CommentType {
  id: string;
  _id: string;
  content: string;
  author: {
    username: string;
    displayName: string;
    avatar: string;
  };
  post: string;
  parentComment?: string | null;
  likesCount: number;
  isLiked: boolean;
  isDeleted: boolean;
  createdAt: string;
  replies: CommentType[];
}

interface CommentSectionProps {
  postId: string;
}

export default function CommentSection({ postId }: CommentSectionProps) {
  const { user } = useAuth();
  const [comments, setComments] = useState<CommentType[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Sorting: 'newest' or 'likes'
  const [sortBy, setSortBy] = useState<'newest' | 'likes'>('newest');

  // Active form trackers
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const fetchComments = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/comments?postId=${postId}`);
      if (res.ok) {
        const data = await res.json();
        setComments(data.comments || []);
      }
    } catch (err) {
      console.error('Error fetching comments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [postId]);

  // Handle new top-level comment submission
  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('You must be signed in to comment.');
      return;
    }
    if (!newCommentText.trim()) return;

    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId,
          content: newCommentText,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to post comment.');
        return;
      }

      setNewCommentText('');
      // Inject new comment at top of list
      setComments((prev) => [data.comment, ...prev]);
      toast.success('Comment posted!');
    } catch (err) {
      console.error('Failed to post comment:', err);
      toast.error('Network error.');
    }
  };

  // Handle reply submission
  const handleSubmitReply = async (parentCommentId: string) => {
    if (!user) {
      toast.error('You must be signed in to reply.');
      return;
    }
    if (!replyText.trim()) return;

    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId,
          content: replyText,
          parentCommentId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to post reply.');
        return;
      }

      setReplyText('');
      setReplyingToId(null);

      // Deep inject helper to insert reply in tree locally
      const insertReply = (list: CommentType[]): CommentType[] => {
        return list.map((item) => {
          if (item.id === parentCommentId) {
            return { ...item, replies: [data.comment, ...item.replies] };
          } else if (item.replies && item.replies.length > 0) {
            return { ...item, replies: insertReply(item.replies) };
          }
          return item;
        });
      };

      setComments((prev) => insertReply(prev));
      toast.success('Reply posted!');
    } catch (err) {
      console.error('Failed to post reply:', err);
      toast.error('Network error.');
    }
  };

  // Handle editing comment
  const handleSubmitEdit = async (commentId: string) => {
    if (!editText.trim()) return;

    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editText }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to update comment.');
        return;
      }

      setEditingId(null);
      setEditText('');

      // Update tree locally
      const updateCommentInTree = (list: CommentType[]): CommentType[] => {
        return list.map((item) => {
          if (item.id === commentId) {
            return { ...item, content: data.comment.content };
          } else if (item.replies && item.replies.length > 0) {
            return { ...item, replies: updateCommentInTree(item.replies) };
          }
          return item;
        });
      };

      setComments((prev) => updateCommentInTree(prev));
      toast.success('Comment updated!');
    } catch (err) {
      console.error('Failed to edit comment:', err);
      toast.error('Network error.');
    }
  };

  // Handle soft deleting comment
  const handleDeleteComment = async (commentId: string) => {
    if (!confirm('Are you sure you want to delete this comment?')) return;

    try {
      const res = await fetch(`/api/comments/${commentId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to delete comment.');
        return;
      }

      // Update tree locally (mask text)
      const deleteInTree = (list: CommentType[]): CommentType[] => {
        return list.map((item) => {
          if (item.id === commentId) {
            return {
              ...item,
              isDeleted: true,
              content: '[comment deleted]',
              author: {
                username: 'deleted',
                displayName: '[deleted]',
                avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=deleted`,
              },
            };
          } else if (item.replies && item.replies.length > 0) {
            return { ...item, replies: deleteInTree(item.replies) };
          }
          return item;
        });
      };

      setComments((prev) => deleteInTree(prev));
      toast.success('Comment deleted.');
    } catch (err) {
      console.error('Failed to delete comment:', err);
      toast.error('Network error.');
    }
  };

  // Handle comment liking toggle
  const handleLikeComment = async (commentId: string) => {
    if (!user) {
      toast.error('You must sign in to like comments.');
      return;
    }

    try {
      const res = await fetch('/api/likes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetId: commentId,
          targetModel: 'Comment',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to toggle like.');
        return;
      }

      const increment = data.liked ? 1 : -1;

      // Update tree locally
      const updateLikesInTree = (list: CommentType[]): CommentType[] => {
        return list.map((item) => {
          if (item.id === commentId) {
            return {
              ...item,
              isLiked: data.liked,
              likesCount: Math.max(0, item.likesCount + increment),
            };
          } else if (item.replies && item.replies.length > 0) {
            return { ...item, replies: updateLikesInTree(item.replies) };
          }
          return item;
        });
      };

      setComments((prev) => updateLikesInTree(prev));
    } catch (err) {
      console.error('Failed to like comment:', err);
    }
  };

  // Sort comments recursively helper
  const sortThreadedComments = (list: CommentType[]): CommentType[] => {
    const sorted = [...list];
    if (sortBy === 'newest') {
      sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      sorted.sort((a, b) => b.likesCount - a.likesCount);
    }

    return sorted.map((item) => ({
      ...item,
      replies: item.replies ? sortThreadedComments(item.replies) : [],
    }));
  };

  const sortedComments = sortThreadedComments(comments);

  // Recursive Comment Node Component
  const CommentItem = ({ comment, depth = 0 }: { comment: CommentType; depth: number }) => {
    const isOwner = user && user.username === comment.author.username;
    const isAdmin = user && user.role === 'admin';
    const [collapsed, setCollapsed] = useState(false);

    const handleReplyClick = () => {
      setReplyingToId(comment.id);
      setReplyText(`@${comment.author.username} `);
    };

    const handleEditClick = () => {
      setEditingId(comment.id);
      setEditText(comment.content);
    };

    return (
      <div className="text-left mt-4 select-none">
        <div className="flex space-x-3">
          {/* Avatar */}
          <img
            src={comment.author.avatar}
            alt={comment.author.username}
            className="w-8 h-8 rounded-full border border-white/10 shrink-0 bg-cyber-gray"
          />

          <div className="flex-1 min-w-0">
            {/* Header info */}
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-gray-200">{comment.author.displayName}</span>
              <span className="text-[10px] text-gray-500 font-mono">@{comment.author.username}</span>
              <span className="text-[9px] text-gray-600 font-mono">•</span>
              <span className="text-[9px] text-gray-500 font-mono">
                {new Date(comment.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>
            </div>

            {/* Content text */}
            {editingId === comment.id ? (
              <div className="mt-2 space-y-2">
                <textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  className="w-full text-xs p-2 rounded-lg bg-cyber-dark border border-neon-cyan/30 text-gray-100 focus:outline-none focus:border-neon-cyan"
                  rows={2}
                />
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleSubmitEdit(comment.id)}
                    className="px-3 py-1 rounded bg-neon-cyan/20 border border-neon-cyan/30 text-neon-cyan text-[10px] font-bold"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="px-3 py-1 rounded bg-white/5 border border-white/10 text-gray-400 text-[10px] font-bold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-gray-300 mt-1.5 leading-relaxed break-words whitespace-pre-wrap">
                {comment.content}
              </p>
            )}

            {/* Interaction Buttons (hidden if deleted) */}
            {!comment.isDeleted && editingId !== comment.id && (
              <div className="flex items-center space-x-4 mt-2 text-[10px] text-gray-500 font-bold uppercase tracking-wider">
                <button
                  onClick={() => handleLikeComment(comment.id)}
                  className={`flex items-center space-x-1 hover:text-neon-cyan transition-colors ${comment.isLiked ? 'text-neon-cyan' : ''}`}
                >
                  <ThumbsUp className="w-3.5 h-3.5 shrink-0" />
                  <span>{comment.likesCount}</span>
                </button>

                <button
                  onClick={handleReplyClick}
                  className="flex items-center space-x-1 hover:text-neon-fuchsia transition-colors"
                >
                  <CornerDownRight className="w-3.5 h-3.5 shrink-0" />
                  <span>Reply</span>
                </button>

                {isOwner && (
                  <button
                    onClick={handleEditClick}
                    className="hover:text-neon-cyan transition-colors flex items-center space-x-1"
                  >
                    <Edit2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Edit</span>
                  </button>
                )}

                {(isOwner || isAdmin) && (
                  <button
                    onClick={() => handleDeleteComment(comment.id)}
                    className="hover:text-red-400 transition-colors flex items-center space-x-1"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            )}

            {/* Nested Reply Form */}
            {replyingToId === comment.id && (
              <div className="mt-3 flex space-x-2 items-start">
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type a threaded response..."
                  className="w-full text-xs p-2 rounded-lg bg-cyber-dark border border-neon-fuchsia/30 text-gray-100 focus:outline-none focus:border-neon-fuchsia"
                  rows={2}
                />
                <div className="flex flex-col space-y-1">
                  <button
                    onClick={() => handleSubmitReply(comment.id)}
                    className="p-2 rounded bg-neon-fuchsia/20 border border-neon-fuchsia/30 text-neon-fuchsia"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setReplyingToId(null)}
                    className="p-2 rounded bg-white/5 border border-white/10 text-gray-400"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Recursive Replies Tree Renders */}
            {comment.replies && comment.replies.length > 0 && (
              <div>
                <button
                  onClick={() => setCollapsed(!collapsed)}
                  className="inline-flex items-center text-[10px] text-gray-500 font-semibold hover:text-neon-cyan transition-colors mt-2"
                >
                  {collapsed ? (
                    <>
                      <ChevronDown className="w-3 h-3 mr-1" />
                      Show {comment.replies.length} replies
                    </>
                  ) : (
                    <>
                      <ChevronUp className="w-3 h-3 mr-1" />
                      Hide replies
                    </>
                  )}
                </button>

                {!collapsed && (
                  <div className="pl-4 border-l border-white/5 mt-2 space-y-1">
                    {comment.replies.map((reply) => (
                      <CommentItem key={reply.id} comment={reply} depth={depth + 1} />
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="border-t border-white/5 pt-8 mt-12">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-gray-100 flex items-center space-x-2">
          <MessageSquare className="w-5 h-5 text-neon-cyan shrink-0" />
          <span>Discussion Thread ({comments.length})</span>
        </h3>
        
        {/* Thread Sorters */}
        <div className="flex items-center space-x-2 border border-white/10 rounded-lg p-0.5 bg-cyber-dark text-xs">
          <button
            onClick={() => setSortBy('newest')}
            className={`px-3 py-1 rounded-md font-medium transition-all ${sortBy === 'newest' ? 'bg-neon-cyan/20 text-neon-cyan' : 'text-gray-400 hover:text-gray-200'}`}
          >
            Newest
          </button>
          <button
            onClick={() => setSortBy('likes')}
            className={`px-3 py-1 rounded-md font-medium transition-all ${sortBy === 'likes' ? 'bg-neon-cyan/20 text-neon-cyan' : 'text-gray-400 hover:text-gray-200'}`}
          >
            Top Voted
          </button>
        </div>
      </div>

      {/* Main Comment Posting form */}
      {user ? (
        <form onSubmit={handleSubmitComment} className="flex space-x-3 items-start mb-8">
          <img
            src={user.avatar}
            alt={user.username}
            className="w-9 h-9 rounded-full border border-white/15 bg-cyber-gray shrink-0"
          />
          <div className="flex-1 relative">
            <textarea
              value={newCommentText}
              onChange={(e) => setNewCommentText(e.target.value)}
              placeholder="Join the discussion... (Markdown supported)"
              className="w-full text-sm p-3.5 pr-12 rounded-xl bg-cyber-dark border border-white/10 text-gray-100 focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/50 shadow-inner"
              rows={3}
            />
            <button
              type="submit"
              className="absolute right-3.5 bottom-3.5 p-2 rounded-lg bg-neon-cyan/20 border border-neon-cyan/30 text-neon-cyan hover:bg-neon-cyan/30 hover:shadow-[0_0_10px_rgba(0,243,255,0.2)] transition-all"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      ) : (
        <div className="p-6 rounded-xl border border-dashed border-white/10 text-center text-xs text-gray-500 mb-8 bg-white/1">
          Please{' '}
          <a href="/login" className="text-neon-cyan hover:underline">
            sign in
          </a>{' '}
          to join the conversation and reply to this post.
        </div>
      )}

      {/* Comment Loader */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="animate-pulse flex space-x-3">
              <div className="w-8 h-8 rounded-full bg-white/5" />
              <div className="flex-1 space-y-2 py-1">
                <div className="h-2.5 bg-white/5 rounded w-1/4" />
                <div className="h-2 bg-white/5 rounded w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="py-12 text-center text-xs text-gray-500">
          No comments yet. Be the first to start the discussion thread!
        </div>
      ) : (
        <div className="space-y-4 divide-y divide-white/5">
          {sortedComments.map((comment) => (
            <CommentItem key={comment.id} comment={comment} depth={0} />
          ))}
        </div>
      )}
    </div>
  );
}
