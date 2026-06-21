import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import { signToken, setAuthCookie } from '@/lib/auth';
import { rateLimiter, getClientIp } from '@/lib/middleware';

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rateCheck = rateLimiter(`login_${ip}`, 10, 60 * 1000); // 10 login requests per minute
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please try again in a minute.' },
        { status: 429 }
      );
    }

    await dbConnect();
    const body = await req.json();
    const { identifier, password } = body; // identifier can be email or username

    if (!identifier || !password) {
      return NextResponse.json(
        { error: 'Email/username and password are required.' },
        { status: 400 }
      );
    }

    const searchKey = identifier.toLowerCase().trim();

    // Find user by email or username
    const user = await User.findOne({
      $or: [{ email: searchKey }, { username: searchKey }],
    });

    if (!user) {
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 400 });
    }

    // Check if user is suspended
    if (user.isSuspended) {
      return NextResponse.json(
        { error: 'This account has been suspended by an administrator.' },
        { status: 403 }
      );
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 400 });
    }

    // Generate token
    const token = signToken({
      userId: user._id.toString(),
      role: user.role,
    });

    // Save token in cookie
    await setAuthCookie(token);

    return NextResponse.json({
      message: 'Login successful',
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
        avatar: user.avatar,
        bio: user.bio,
        role: user.role,
        readingStreak: user.readingStreak,
      },
    });
  } catch (error) {
    console.error('Login API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
