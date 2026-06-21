import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Notification from '@/models/Notification';
import { checkAuth } from '@/lib/middleware';
import mongoose from 'mongoose';

// GET /api/notifications - Fetch notifications for authenticated user
export async function GET() {
  try {
    const auth = await checkAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const userId = auth.user?._id;

    const notifications = await Notification.find({ recipient: userId })
      .sort({ createdAt: -1 })
      .populate('sender', 'username displayName avatar')
      .populate('post', 'title slug')
      .populate('comment', 'content')
      .exec();

    // Count unread notifications
    const unreadCount = await Notification.countDocuments({ recipient: userId, isRead: false });

    return NextResponse.json({
      notifications,
      unreadCount,
    });
  } catch (error) {
    console.error('GET Notifications API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// PUT /api/notifications - Mark notifications as read (either all or specific IDs)
export async function PUT(req: Request) {
  try {
    const auth = await checkAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const userId = auth.user?._id;
    const body = await req.json();
    const { notificationIds } = body; // Optional: array of notification IDs. If omitted, mark all as read.

    const filter: any = { recipient: userId };
    
    if (notificationIds && Array.isArray(notificationIds)) {
      filter._id = { $in: notificationIds.map((id) => new mongoose.Types.ObjectId(id)) };
    }

    await Notification.updateMany(filter, { $set: { isRead: true } });

    return NextResponse.json({
      message: 'Notifications updated successfully',
    });
  } catch (error) {
    console.error('PUT Notifications API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
