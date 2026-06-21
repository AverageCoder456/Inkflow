import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Like from '@/models/Like';
import Post from '@/models/Post';
import Comment from '@/models/Comment';
import Notification from '@/models/Notification';
import { checkAuth } from '@/lib/middleware';
import mongoose from 'mongoose';

// POST /api/likes - Toggle like on a Post or Comment
export async function POST(req: Request) {
  try {
    const auth = await checkAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const body = await req.json();
    const { targetId, targetModel } = body;

    if (!targetId || !targetModel || !['Post', 'Comment'].includes(targetModel)) {
      return NextResponse.json({ error: 'Valid targetId and targetModel (Post or Comment) are required.' }, { status: 400 });
    }

    const userId = auth.user?._id;
    if (!userId) {
      return NextResponse.json({ error: 'Authentication required. Please log in.' }, { status: 401 });
    }
    const targetObjId = new mongoose.Types.ObjectId(targetId);

    // Verify target exists and fetch author for notification
    let targetAuthor: mongoose.Types.ObjectId | null = null;
    let postRefId: mongoose.Types.ObjectId | null = null;
    let commentRefId: mongoose.Types.ObjectId | null = null;

    if (targetModel === 'Post') {
      const post = await Post.findById(targetObjId);
      if (!post || post.isDeleted) {
        return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
      }
      targetAuthor = post.author;
      postRefId = post._id as mongoose.Types.ObjectId;
    } else {
      const comment = await Comment.findById(targetObjId);
      if (!comment || comment.isDeleted) {
        return NextResponse.json({ error: 'Comment not found.' }, { status: 404 });
      }
      targetAuthor = comment.author;
      commentRefId = comment._id as mongoose.Types.ObjectId;
      postRefId = comment.post;
    }

    // Check if like already exists
    const existingLike = await Like.findOne({ user: userId, targetId: targetObjId });

    if (existingLike) {
      // Unlike
      await Like.findOneAndDelete({ user: userId, targetId: targetObjId });
      return NextResponse.json({ liked: false, message: 'Unliked successfully' });
    } else {
      // Like
      await Like.create({
        user: userId,
        targetId: targetObjId,
        targetModel,
      });

      // Create Notification if liking someone else's content
      if (targetAuthor && targetAuthor.toString() !== userId.toString()) {
        await Notification.create({
          recipient: targetAuthor,
          sender: userId,
          type: 'like',
          post: postRefId,
          comment: commentRefId,
          isRead: false,
        });
      }

      return NextResponse.json({ liked: true, message: 'Liked successfully' });
    }
  } catch (error) {
    console.error('POST Like API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
