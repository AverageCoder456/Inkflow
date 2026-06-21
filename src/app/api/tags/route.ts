import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Tag from '@/models/Tag';

// GET /api/tags - List all tags
export async function GET() {
  try {
    await dbConnect();
    const tags = await Tag.find({}).sort({ name: 1 }).exec();
    return NextResponse.json({ tags });
  } catch (error) {
    console.error('GET Tags API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
