import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import { checkAdmin } from '@/lib/middleware';

// GET /api/users - List all users (Admin only)
export async function GET() {
  try {
    const adminCheck = await checkAdmin();
    if (adminCheck.error) {
      return NextResponse.json({ error: adminCheck.error }, { status: adminCheck.status });
    }

    await dbConnect();
    const users = await User.find({})
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .exec();

    return NextResponse.json({ users });
  } catch (error) {
    console.error('GET Users Admin API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// PUT /api/users - Toggle suspension status for a user (Admin only)
export async function PUT(req: Request) {
  try {
    const adminCheck = await checkAdmin();
    if (adminCheck.error) {
      return NextResponse.json({ error: adminCheck.error }, { status: adminCheck.status });
    }

    await dbConnect();
    const body = await req.json();
    const { userId, suspend } = body; // suspend: boolean

    if (!userId || suspend === undefined) {
      return NextResponse.json({ error: 'userId and suspend fields are required.' }, { status: 400 });
    }

    // Prevent admin from suspending themselves
    if (userId.toString() === adminCheck.user?._id.toString()) {
      return NextResponse.json({ error: 'You cannot suspend yourself.' }, { status: 400 });
    }

    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    user.isSuspended = suspend;
    await user.save();

    return NextResponse.json({
      message: `User account has been ${suspend ? 'suspended' : 'activated'} successfully.`,
      user: {
        id: user._id,
        username: user.username,
        isSuspended: user.isSuspended,
      },
    });
  } catch (error) {
    console.error('PUT Suspend User Admin API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
