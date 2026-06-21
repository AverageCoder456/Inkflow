import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import { signToken, setAuthCookie } from '@/lib/auth';
import { rateLimiter, getClientIp } from '@/lib/middleware';

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rateCheck = rateLimiter(`register_${ip}`, 5, 60 * 1000); // 5 register requests per minute
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: 'Too many registration attempts. Please try again in a minute.' },
        { status: 429 }
      );
    }

    await dbConnect();
    const body = await req.json();
    const { username, email, password, displayName, avatar, bio } = body;

    // Validation
    if (!username || !email || !password || !displayName) {
      return NextResponse.json(
        { error: 'All fields (username, email, password, displayName) are required.' },
        { status: 400 }
      );
    }

    const usernameLower = username.toLowerCase().trim();
    const emailLower = email.toLowerCase().trim();

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ username: usernameLower }, { email: emailLower }],
    });

    if (existingUser) {
      if (existingUser.username === usernameLower) {
        return NextResponse.json({ error: 'Username is already taken.' }, { status: 400 });
      }
      return NextResponse.json({ error: 'Email is already registered.' }, { status: 400 });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create new user
    const newUser = await User.create({
      username: usernameLower,
      email: emailLower,
      passwordHash,
      displayName: displayName.trim(),
      avatar: avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${usernameLower}`,
      bio: bio || '',
    });

    // Generate JWT token
    const token = signToken({
      userId: newUser._id.toString(),
      role: newUser.role,
    });

    // Set auth cookie
    await setAuthCookie(token);

    // Return user info
    return NextResponse.json(
      {
        message: 'Registration successful',
        user: {
          id: newUser._id,
          username: newUser.username,
          email: newUser.email,
          displayName: newUser.displayName,
          avatar: newUser.avatar,
          bio: newUser.bio,
          role: newUser.role,
          readingStreak: newUser.readingStreak,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Registration API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
