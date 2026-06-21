import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Bookmark from '@/models/Bookmark';
import Post from '@/models/Post';
import { checkAuth } from '@/lib/middleware';
import mongoose from 'mongoose';

// GET /api/bookmarks - Retrieve bookmarked posts for authenticated user
export async function GET(req: Request) {
  try {
    const auth = await checkAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const limit = parseInt(url.searchParams.get('limit') || '10', 10);
    const skip = (page - 1) * limit;

    const userId = auth.user?._id;

    // Find user bookmarks
    const totalBookmarks = await Bookmark.countDocuments({ user: userId });
    
    const bookmarks = await Bookmark.find({ user: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: 'post',
        match: { isDeleted: false },
        populate: [
          { path: 'author', select: 'username displayName avatar bio' },
          { path: 'category', select: 'name slug' },
          { path: 'tags', select: 'name slug' }
        ]
      })
      .exec();

    // Filter out bookmarks where the post is null (e.g. was deleted or didn't match populate filter)
    const validBookmarks = bookmarks.filter((b) => b.post !== null);
    const posts = validBookmarks.map((b) => b.post);

    const totalPages = Math.ceil(totalBookmarks / limit);

    return NextResponse.json({
      posts,
      page,
      totalPages,
      totalPosts: totalBookmarks,
    });
  } catch (error) {
    console.error('GET Bookmarks API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// POST /api/bookmarks - Toggle bookmark on a post
export async function POST(req: Request) {
  try {
    const auth = await checkAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const body = await req.json();
    const { postId } = body;

    if (!postId || !mongoose.Types.ObjectId.isValid(postId)) {
      return NextResponse.json({ error: 'Valid postId is required.' }, { status: 400 });
    }

    const userId = auth.user?._id;
    const postObjId = new mongoose.Types.ObjectId(postId);

    // Verify post exists
    const post = await Post.findOne({ _id: postObjId, isDeleted: false });
    if (!post) {
      return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
    }

    // Check if bookmark already exists
    const existingBookmark = await Bookmark.findOne({ user: userId, post: postObjId });

    if (existingBookmark) {
      // Remove bookmark
      await Bookmark.findOneAndDelete({ user: userId, post: postObjId });
      return NextResponse.json({ bookmarked: false, message: 'Bookmark removed successfully' });
    } else {
      // Add bookmark
      await Bookmark.create({
        user: userId,
        post: postObjId,
      });
      return NextResponse.json({ bookmarked: true, message: 'Bookmark added successfully' });
    }
  } catch (error) {
    console.error('POST Bookmark API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
