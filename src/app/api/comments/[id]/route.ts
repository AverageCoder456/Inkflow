import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Comment from '@/models/Comment';
import { checkAuth } from '@/lib/middleware';

// PUT /api/comments/[id] - Edit own comment
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await checkAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;
    const body = await req.json();
    const { content } = body;

    if (!content || !content.trim()) {
      return NextResponse.json({ error: 'Comment content is required.' }, { status: 400 });
    }

    const comment = await Comment.findOne({ _id: id, isDeleted: false });
    if (!comment) {
      return NextResponse.json({ error: 'Comment not found.' }, { status: 404 });
    }

    // Authorization: Owner only
    if (comment.author.toString() !== auth.user?._id.toString()) {
      return NextResponse.json({ error: 'You are not authorized to edit this comment.' }, { status: 403 });
    }

    comment.content = content.trim();
    await comment.save();

    return NextResponse.json({
      message: 'Comment updated successfully',
      comment,
    });
  } catch (error) {
    console.error('PUT Comment API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// DELETE /api/comments/[id] - Soft delete comment (Owner or Admin)
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await checkAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const { id } = await params;

    const comment = await Comment.findOne({ _id: id, isDeleted: false });
    if (!comment) {
      return NextResponse.json({ error: 'Comment not found.' }, { status: 404 });
    }

    // Authorization: Owner or Admin
    if (comment.author.toString() !== auth.user?._id.toString() && auth.user?.role !== 'admin') {
      return NextResponse.json({ error: 'You are not authorized to delete this comment.' }, { status: 403 });
    }

    // Apply soft deletion
    comment.isDeleted = true;
    await comment.save();

    return NextResponse.json({
      message: 'Comment deleted successfully (soft deletion applied)',
    });
  } catch (error) {
    console.error('DELETE Comment API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
