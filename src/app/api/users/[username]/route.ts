import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import Post from '@/models/Post';
import Comment from '@/models/Comment';

// GET /api/users/[username] - Fetch user profile and stats
export async function GET(
  req: Request,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    await dbConnect();
    const { username } = await params;

    const user = await User.findOne({ username: username.toLowerCase() }).select('-passwordHash');

    if (!user) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    if (user.isSuspended) {
      return NextResponse.json({ error: 'This profile is currently unavailable.' }, { status: 403 });
    }

    // Get statistics
    const [totalPosts, totalComments] = await Promise.all([
      Post.countDocuments({ author: user._id, status: 'published', isDeleted: false }),
      Comment.countDocuments({ author: user._id, isDeleted: false }),
    ]);

    return NextResponse.json({
      user: {
        id: user._id,
        username: user.username,
        displayName: user.displayName,
        avatar: user.avatar,
        bio: user.bio,
        createdAt: user.createdAt,
        socialLinks: user.socialLinks,
        readingStreak: user.readingStreak,
      },
      stats: {
        totalPosts,
        totalComments,
      },
    });
  } catch (error) {
    console.error('GET User Profile API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
