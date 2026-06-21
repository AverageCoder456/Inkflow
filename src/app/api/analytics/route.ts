import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import Post from '@/models/Post';
import Comment from '@/models/Comment';
import Like from '@/models/Like';
import { checkAuth } from '@/lib/middleware';

// GET /api/analytics - Get author dashboard stats (or admin stats)
export async function GET() {
  try {
    const auth = await checkAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const user = auth.user;

    // Check if Administrator
    if (user?.role === 'admin') {
      const [
        totalUsers,
        totalPosts,
        totalComments,
        totalLikes,
        recentUsers,
        recentPosts,
      ] = await Promise.all([
        User.countDocuments({}),
        Post.countDocuments({ isDeleted: false }),
        Comment.countDocuments({ isDeleted: false }),
        Like.countDocuments({}),
        User.find({}).select('-passwordHash').sort({ createdAt: -1 }).limit(5).exec(),
        Post.find({ isDeleted: false })
          .sort({ createdAt: -1 })
          .limit(5)
          .populate('author', 'username displayName avatar')
          .exec(),
      ]);

      return NextResponse.json({
        isGlobalAdmin: true,
        stats: {
          totalUsers,
          totalPosts,
          totalComments,
          totalLikes,
        },
        recentUsers,
        recentPosts,
      });
    }

    // Normal User / Creator analytics
    const userId = user?._id;

    // 1. Core Post metrics
    const [totalPosts, draftsCount, publishedCount] = await Promise.all([
      Post.countDocuments({ author: userId, isDeleted: false }),
      Post.countDocuments({ author: userId, status: 'draft', isDeleted: false }),
      Post.countDocuments({ author: userId, status: 'published', isDeleted: false }),
    ]);

    // 2. Sum of views on all posts by this author
    const postViewsResult = await Post.aggregate([
      { $match: { author: userId, isDeleted: false } },
      { $group: { _id: null, totalViews: { $sum: '$views' } } },
    ]);
    const viewsReceived = postViewsResult.length > 0 ? postViewsResult[0].totalViews : 0;

    // 3. Sum of likes received on all posts by this author
    const postLikesResult = await Post.aggregate([
      { $match: { author: userId, isDeleted: false } },
      { $group: { _id: null, totalLikes: { $sum: '$likesCount' } } },
    ]);
    const likesReceived = postLikesResult.length > 0 ? postLikesResult[0].totalLikes : 0;

    // 4. Sum of comments received on posts written by this author
    const authorPostIds = await Post.find({ author: userId, isDeleted: false }).select('_id');
    const ids = authorPostIds.map((p) => p._id);
    const commentsReceived = await Comment.countDocuments({ post: { $in: ids }, isDeleted: false });

    // 5. Recent activity (user's recent posts)
    const recentActivity = await Post.find({ author: userId, isDeleted: false })
      .sort({ updatedAt: -1 })
      .limit(5)
      .populate('category', 'name')
      .exec();

    return NextResponse.json({
      isGlobalAdmin: false,
      stats: {
        totalPosts,
        draftsCount,
        publishedCount,
        viewsReceived,
        likesReceived,
        commentsReceived,
      },
      recentActivity,
    });
  } catch (error) {
    console.error('GET Analytics API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
