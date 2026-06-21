import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Post from '@/models/Post';
import Like from '@/models/Like';
import Bookmark from '@/models/Bookmark';
import Category from '@/models/Category';
import Tag from '@/models/Tag';
import User from '@/models/User';
import { checkAuth } from '@/lib/middleware';
import { getAuthUser } from '@/lib/auth';
import mongoose from 'mongoose';

// GET /api/posts/[slug] - Get single post details, increment views, and update user reading streak
export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    await dbConnect();
    const { slug } = await params;

    // Find and update views in one atomic operation
    const post = await Post.findOneAndUpdate(
      { slug, isDeleted: false },
      { $inc: { views: 1 } },
      { new: true }
    )
      .populate('author', 'username displayName avatar bio')
      .populate('category', 'name slug')
      .populate('tags', 'name slug')
      .exec();

    if (!post) {
      return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
    }

    // Check if the current viewer has liked or bookmarked this post
    let liked = false;
    let bookmarked = false;
    const authPayload = await getAuthUser();

    if (authPayload) {
      const userId = new mongoose.Types.ObjectId(authPayload.userId);
      const [likeRecord, bookmarkRecord, userDoc] = await Promise.all([
        Like.findOne({ user: userId, targetId: post._id }),
        Bookmark.findOne({ user: userId, post: post._id }),
        User.findById(userId),
      ]);
      
      liked = !!likeRecord;
      bookmarked = !!bookmarkRecord;

      // Update User Reading Streak!
      if (userDoc && post.status === 'published') {
        const now = new Date();
        const lastRead = userDoc.readingStreak.lastReadDate;
        
        const todayStr = now.toDateString();
        const lastReadStr = lastRead ? new Date(lastRead).toDateString() : '';

        if (lastReadStr !== todayStr) {
          const oneDayMs = 24 * 60 * 60 * 1000;
          
          // Clear time values for comparison
          const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
          const lastReadStart = lastRead 
            ? new Date(lastRead.getFullYear(), lastRead.getMonth(), lastRead.getDate()).getTime()
            : 0;

          const diffMs = todayStart - lastReadStart;

          if (diffMs <= oneDayMs) {
            // Read yesterday, increment streak
            userDoc.readingStreak.current += 1;
          } else {
            // Broke the streak, reset to 1
            userDoc.readingStreak.current = 1;
          }
          userDoc.readingStreak.lastReadDate = now;
          await userDoc.save();
        }
      }
    }

    return NextResponse.json({
      post,
      liked,
      bookmarked,
    });
  } catch (error) {
    console.error('GET Post by Slug API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// PUT /api/posts/[slug] - Edit post (Authenticated author or admin)
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const auth = await checkAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { slug } = await params;
    const body = await req.json();
    const { title, content, summary, coverImage, categoryId, tags, status } = body;

    // Find post
    const post = await Post.findOne({ slug, isDeleted: false });
    if (!post) {
      return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
    }

    // Authorization: Owner or Admin
    if (post.author.toString() !== auth.user?._id.toString() && auth.user?.role !== 'admin') {
      return NextResponse.json({ error: 'You are not authorized to edit this post.' }, { status: 403 });
    }

    // Update fields
    if (title !== undefined) {
      post.title = title;
      post.slug = ''; // Clear it to force recalculation based on the new title
    }
    if (content !== undefined) post.content = content;
    if (summary !== undefined) post.summary = summary;
    if (coverImage !== undefined) post.coverImage = coverImage;
    if (status !== undefined) post.status = status;

    if (categoryId !== undefined) {
      const categoryExists = await Category.findById(categoryId);
      if (!categoryExists) {
        return NextResponse.json({ error: 'Selected category does not exist.' }, { status: 400 });
      }
      post.category = categoryId;
    }

    if (tags !== undefined && Array.isArray(tags)) {
      const tagIds: mongoose.Types.ObjectId[] = [];
      for (const tagVal of tags) {
        if (mongoose.Types.ObjectId.isValid(tagVal)) {
          tagIds.push(new mongoose.Types.ObjectId(tagVal));
        } else if (typeof tagVal === 'string' && tagVal.trim()) {
          const cleanTagName = tagVal.trim();
          const cleanTagSlug = cleanTagName.toLowerCase().replace(/\s+/g, '-').replace(/[^\w\-]+/g, '');
          
          let tagDoc = await Tag.findOne({ slug: cleanTagSlug });
          if (!tagDoc) {
            tagDoc = await Tag.create({ name: cleanTagName, slug: cleanTagSlug });
          }
          tagIds.push(tagDoc._id as mongoose.Types.ObjectId);
        }
      }
      post.tags = tagIds;
    }

    await post.save();

    return NextResponse.json({
      message: 'Post updated successfully',
      post,
    });
  } catch (error) {
    console.error('PUT Post API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// DELETE /api/posts/[slug] - Soft Delete post (Authenticated author or admin)
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const auth = await checkAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { slug } = await params;

    const post = await Post.findOne({ slug, isDeleted: false });
    if (!post) {
      return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
    }

    // Authorization: Owner or Admin
    if (post.author.toString() !== auth.user?._id.toString() && auth.user?.role !== 'admin') {
      return NextResponse.json({ error: 'You are not authorized to delete this post.' }, { status: 403 });
    }

    // Soft delete
    post.isDeleted = true;
    await post.save();

    return NextResponse.json({
      message: 'Post deleted successfully (soft deletion applied)',
    });
  } catch (error) {
    console.error('DELETE Post API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
