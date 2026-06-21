import { NextResponse } from 'next/server';
import { checkAuth } from '@/lib/middleware';

export async function GET() {
  try {
    const authResult = await checkAuth();
    if (authResult.error) {
      // Return 401 but don't log it as a critical server error since it's just an unauthenticated visitor
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    return NextResponse.json({
      user: {
        id: authResult.user?._id,
        username: authResult.user?.username,
        email: authResult.user?.email,
        displayName: authResult.user?.displayName,
        avatar: authResult.user?.avatar,
        bio: authResult.user?.bio,
        role: authResult.user?.role,
        readingStreak: authResult.user?.readingStreak,
        socialLinks: authResult.user?.socialLinks,
      },
    });
  } catch (error) {
    console.error('Auth /me API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
