import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Post from '@/models/Post';
import Category from '@/models/Category';
import Tag from '@/models/Tag';
import User from '@/models/User';
import { checkAuth } from '@/lib/middleware';
import mongoose from 'mongoose';

// GET /api/posts - Get posts list (paginated, sorted, filtered)
export async function GET(req: Request) {
  try {
    await dbConnect();
    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const limit = parseInt(url.searchParams.get('limit') || '10', 10);
    const skip = (page - 1) * limit;

    const categorySlug = url.searchParams.get('category');
    const tagSlug = url.searchParams.get('tag');
    const authorUsername = url.searchParams.get('author');
    const statusQuery = url.searchParams.get('status') || 'published';
    const sortBy = url.searchParams.get('sort') || 'newest';

    // Base query filter
    const query: any = { isDeleted: false };

    // Resolve category if slug is passed
    if (categorySlug) {
      const category = await Category.findOne({ slug: categorySlug });
      if (category) {
        query.category = category._id;
      } else {
        // If category is passed but doesn't exist, return empty page
        return NextResponse.json({ posts: [], page, totalPages: 0, totalPosts: 0 });
      }
    }

    // Resolve tag if slug is passed
    if (tagSlug) {
      const tag = await Tag.findOne({ slug: tagSlug });
      if (tag) {
        query.tags = tag._id;
      } else {
        return NextResponse.json({ posts: [], page, totalPages: 0, totalPosts: 0 });
      }
    }

    // Resolve author if username is passed
    if (authorUsername) {
      const author = await User.findOne({ username: authorUsername.toLowerCase() });
      if (author) {
        query.author = author._id;
      } else {
        return NextResponse.json({ posts: [], page, totalPages: 0, totalPosts: 0 });
      }
    }

    // Status filtering - only allow draft view for the owner, handled by middleware if requesting drafts
    if (statusQuery === 'draft') {
      const auth = await checkAuth();
      if (auth.error) {
        return NextResponse.json({ error: 'Auth required to view drafts' }, { status: 401 });
      }
      query.status = 'draft';
      // Restrict drafts only to the author unless they are an admin
      if (auth.user?.role !== 'admin') {
        query.author = auth.user?._id;
      }
    } else {
      query.status = 'published';
    }

    let sortStage: any = { publishedAt: -1 };
    let useAggregation = false;

    // Set sorting options
    if (sortBy === 'oldest') {
      sortStage = { publishedAt: 1 };
    } else if (sortBy === 'views') {
      sortStage = { views: -1 };
    } else if (sortBy === 'likes') {
      sortStage = { likesCount: -1 };
    } else if (sortBy === 'trending') {
      // Engagement Score = views + likes * 5
      useAggregation = true;
    }

    let posts;
    let totalPosts;

    if (useAggregation) {
      // Use Mongoose Aggregation to calculate engagement score in database and sort
      const pipeline: any[] = [
        { $match: query },
        {
          $addFields: {
            engagementScore: {
              $add: [
                '$views',
                { $multiply: [{ $ifNull: ['$likesCount', 0] }, 5] }
              ]
            }
          }
        },
        { $sort: { engagementScore: -1, publishedAt: -1 } },
        { $skip: skip },
        { $limit: limit },
        // Lookup author
        {
          $lookup: {
            from: 'users',
            localField: 'author',
            foreignField: '_id',
            as: 'author'
          }
        },
        { $unwind: '$author' },
        // Lookup category
        {
          $lookup: {
            from: 'categories',
            localField: 'category',
            foreignField: '_id',
            as: 'category'
          }
        },
        { $unwind: '$category' },
        // Lookup tags
        {
          $lookup: {
            from: 'tags',
            localField: 'tags',
            foreignField: '_id',
            as: 'tags'
          }
        },
        // Project output to exclude sensitive data
        {
          $project: {
            'author.passwordHash': 0,
            'author.email': 0,
            'author.role': 0
          }
        }
      ];

      posts = await Post.aggregate(pipeline);
      totalPosts = await Post.countDocuments(query);
    } else {
      // Standard Find Query
      totalPosts = await Post.countDocuments(query);
      posts = await Post.find(query)
        .sort(sortStage)
        .skip(skip)
        .limit(limit)
        .populate('author', 'username displayName avatar bio')
        .populate('category', 'name slug')
        .populate('tags', 'name slug')
        .exec();
    }

    const totalPages = Math.ceil(totalPosts / limit);

    return NextResponse.json({
      posts,
      page,
      totalPages,
      totalPosts,
    });
  } catch (error) {
    console.error('GET Posts API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// POST /api/posts - Create a new blog post (Authenticated)
export async function POST(req: Request) {
  try {
    const auth = await checkAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await dbConnect();
    const body = await req.json();
    const { title, content, summary, coverImage, categoryId, tags, status } = body;

    if (!title || !content || !summary || !categoryId) {
      return NextResponse.json(
        { error: 'Title, content, summary, and category are required.' },
        { status: 400 }
      );
    }

    // Verify Category exists
    const categoryExists = await Category.findById(categoryId);
    if (!categoryExists) {
      return NextResponse.json({ error: 'Selected category does not exist.' }, { status: 400 });
    }

    // Process tags (can be array of IDs or names to map/create)
    const tagIds: mongoose.Types.ObjectId[] = [];
    if (tags && Array.isArray(tags)) {
      for (const tagVal of tags) {
        if (mongoose.Types.ObjectId.isValid(tagVal)) {
          tagIds.push(new mongoose.Types.ObjectId(tagVal));
        } else if (typeof tagVal === 'string' && tagVal.trim()) {
          // If a string tag is provided, search or create it
          const cleanTagName = tagVal.trim();
          const cleanTagSlug = cleanTagName.toLowerCase().replace(/\s+/g, '-').replace(/[^\w\-]+/g, '');
          
          let tagDoc = await Tag.findOne({ slug: cleanTagSlug });
          if (!tagDoc) {
            tagDoc = await Tag.create({ name: cleanTagName, slug: cleanTagSlug });
          }
          tagIds.push(tagDoc._id as mongoose.Types.ObjectId);
        }
      }
    }

    // Create the post
    const post = new Post({
      title,
      content,
      summary,
      coverImage: coverImage || '',
      author: auth.user?._id,
      category: categoryId,
      tags: tagIds,
      status: status === 'published' ? 'published' : 'draft',
      views: 0,
      likesCount: 0,
      isDeleted: false,
    });

    await post.save();

    return NextResponse.json({
      message: 'Post created successfully',
      post,
    }, { status: 201 });
  } catch (error: any) {
    console.error('POST Post API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
