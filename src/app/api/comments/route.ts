import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Comment, { IComment } from '@/models/Comment';
import Post from '@/models/Post';
import Notification from '@/models/Notification';
import Like from '@/models/Like';
import { checkAuth } from '@/lib/middleware';
import { getAuthUser } from '@/lib/auth';
import mongoose from 'mongoose';

// GET /api/comments?postId=... - Get threaded comments tree for a post
export async function GET(req: Request) {
  try {
    await dbConnect();
    const url = new URL(req.url);
    const postId = url.searchParams.get('postId');

    if (!postId || !mongoose.Types.ObjectId.isValid(postId)) {
      return NextResponse.json({ error: 'Valid postId is required.' }, { status: 400 });
    }

    const authPayload = await getAuthUser();
    let userLikes: string[] = [];

    if (authPayload) {
      const likes = await Like.find({
        user: new mongoose.Types.ObjectId(authPayload.userId),
        targetModel: 'Comment'
      });
      userLikes = likes.map((l) => l.targetId.toString());
    }

    // Fetch all comments (including soft-deleted ones, to preserve thread hierarchy)
    const flatComments = await Comment.find({ post: new mongoose.Types.ObjectId(postId) })
      .populate('author', 'username displayName avatar')
      .sort({ createdAt: 1 })
      .lean();

    // Map comments and structure them as a tree
    const commentMap = new Map<string, any>();
    const roots: any[] = [];

    flatComments.forEach((comment: any) => {
      // Add helper fields
      comment.id = comment._id.toString();
      comment.replies = [];
      comment.isLiked = userLikes.includes(comment.id);

      // Mask deleted comment details
      if (comment.isDeleted) {
        comment.content = '[comment deleted]';
        comment.author = {
          username: 'deleted',
          displayName: '[deleted]',
          avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=deleted`,
        };
      }

      commentMap.set(comment.id, comment);
    });

    flatComments.forEach((comment: any) => {
      if (comment.parentComment) {
        const parentId = comment.parentComment.toString();
        const parent = commentMap.get(parentId);
        if (parent) {
          parent.replies.push(comment);
        } else {
          // Fallback if parent not found
          roots.push(comment);
        }
      } else {
        roots.push(comment);
      }
    });

    // Sort roots by newest first
    roots.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json({ comments: roots });
  } catch (error) {
    console.error('GET Comments API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// POST /api/comments - Create a new comment or reply (Authenticated)
export async function POST(req: Request) {
  try {
    const auth = await checkAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const body = await req.json();
    const { postId, content, parentCommentId } = body;

    if (!postId || !content || !content.trim()) {
      return NextResponse.json({ error: 'Post ID and comment content are required.' }, { status: 400 });
    }

    // Verify post exists
    const post = await Post.findOne({ _id: postId, isDeleted: false });
    if (!post) {
      return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
    }

    let parentComment = null;
    if (parentCommentId) {
      if (!mongoose.Types.ObjectId.isValid(parentCommentId)) {
        return NextResponse.json({ error: 'Invalid parent comment ID.' }, { status: 400 });
      }
      parentComment = await Comment.findById(parentCommentId);
      if (!parentComment) {
        return NextResponse.json({ error: 'Parent comment not found.' }, { status: 404 });
      }
    }

    // Create comment
    const comment = await Comment.create({
      post: postId,
      author: auth.user?._id,
      content: content.trim(),
      parentComment: parentCommentId || null,
      likesCount: 0,
      isDeleted: false,
    });

    // Notify author of post or parent comment (social interactions)
    if (parentComment) {
      // Reply notification
      if (parentComment.author.toString() !== auth.user?._id.toString()) {
        await Notification.create({
          recipient: parentComment.author,
          sender: auth.user?._id,
          type: 'reply',
          post: postId,
          comment: comment._id,
          isRead: false,
        });
      }
    } else {
      // Post comment notification
      if (post.author.toString() !== auth.user?._id.toString()) {
        await Notification.create({
          recipient: post.author,
          sender: auth.user?._id,
          type: 'comment',
          post: postId,
          comment: comment._id,
          isRead: false,
        });
      }
    }

    // Populate author details for immediate display on frontend
    const populatedComment = await Comment.findById(comment._id)
      .populate('author', 'username displayName avatar')
      .lean();

    return NextResponse.json({
      message: 'Comment posted successfully',
      comment: {
        ...populatedComment,
        id: populatedComment?._id.toString(),
        replies: [],
        isLiked: false,
      },
    }, { status: 201 });
  } catch (error) {
    console.error('POST Comment API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
