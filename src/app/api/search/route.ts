import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Post from '@/models/Post';
import Category from '@/models/Category';
import Tag from '@/models/Tag';
import User from '@/models/User';

// GET /api/search?q=...&category=...&tag=...&author=...&sort=...&page=...&limit=...
export async function GET(req: Request) {
  try {
    await dbConnect();
    const url = new URL(req.url);
    
    const q = url.searchParams.get('q') || '';
    const categorySlug = url.searchParams.get('category');
    const tagSlug = url.searchParams.get('tag');
    const authorUsername = url.searchParams.get('author');
    const sortBy = url.searchParams.get('sort') || 'newest';
    
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const limit = parseInt(url.searchParams.get('limit') || '10', 10);
    const skip = (page - 1) * limit;

    // Search query construction
    const query: any = { status: 'published', isDeleted: false };

    // Text/Fuzzy Search filter
    if (q.trim()) {
      query.$or = [
        { title: { $regex: q, $options: 'i' } },
        { summary: { $regex: q, $options: 'i' } },
        { content: { $regex: q, $options: 'i' } }
      ];
    }

    // Category filter
    if (categorySlug) {
      const category = await Category.findOne({ slug: categorySlug });
      if (category) {
        query.category = category._id;
      } else {
        return NextResponse.json({ posts: [], page, totalPages: 0, totalPosts: 0 });
      }
    }

    // Tag filter
    if (tagSlug) {
      const tag = await Tag.findOne({ slug: tagSlug });
      if (tag) {
        query.tags = tag._id;
      } else {
        return NextResponse.json({ posts: [], page, totalPages: 0, totalPosts: 0 });
      }
    }

    // Author filter
    if (authorUsername) {
      const author = await User.findOne({ username: authorUsername.toLowerCase() });
      if (author) {
        query.author = author._id;
      } else {
        return NextResponse.json({ posts: [], page, totalPages: 0, totalPosts: 0 });
      }
    }

    // Sorting definition
    let sortOptions: any = { publishedAt: -1 };
    if (sortBy === 'oldest') {
      sortOptions = { publishedAt: 1 };
    } else if (sortBy === 'views') {
      sortOptions = { views: -1 };
    } else if (sortBy === 'likes') {
      sortOptions = { likesCount: -1 };
    }

    // Query execution
    const totalPosts = await Post.countDocuments(query);
    const posts = await Post.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(limit)
      .populate('author', 'username displayName avatar bio')
      .populate('category', 'name slug')
      .populate('tags', 'name slug')
      .exec();

    const totalPages = Math.ceil(totalPosts / limit);

    return NextResponse.json({
      posts,
      page,
      totalPages,
      totalPosts,
    });
  } catch (error) {
    console.error('Search API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
