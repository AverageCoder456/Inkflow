import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IPost extends Document {
  title: string;
  slug: string;
  content: string;
  summary: string;
  coverImage?: string;
  author: mongoose.Types.ObjectId;
  status: 'draft' | 'published';
  category: mongoose.Types.ObjectId;
  tags: mongoose.Types.ObjectId[];
  views: number;
  likesCount: number;
  isDeleted: boolean;
  publishedAt?: Date;
  readingTime: number;
  createdAt: Date;
  updatedAt: Date;
}

const PostSchema: Schema<IPost> = new Schema(
  {
    title: {
      type: String,
      required: [true, 'Post title is required'],
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    content: {
      type: String,
      required: [true, 'Post content is required'],
    },
    summary: {
      type: String,
      required: [true, 'Post summary is required'],
      trim: true,
    },
    coverImage: {
      type: String,
      default: '',
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
      index: true,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    tags: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Tag',
        index: true,
      },
    ],
    views: {
      type: Number,
      default: 0,
    },
    likesCount: {
      type: Number,
      default: 0,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    publishedAt: {
      type: Date,
      index: true,
    },
    readingTime: {
      type: Number,
      default: 1,
    },
  },
  {
    timestamps: true,
  }
);

// Create compound and text indexes for search
PostSchema.index({ title: 'text', summary: 'text', content: 'text' });

// Simple slugify helper
function makeSlug(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')         // Replace spaces with -
    .replace(/[^\w\-]+/g, '')     // Remove all non-word chars
    .replace(/\-\-+/g, '-')       // Replace multiple - with single -
    .replace(/^-+/, '')           // Trim - from start
    .replace(/-+$/, '');          // Trim - from end
}

// Pre-validate hook to auto-generate slug and reading time
PostSchema.pre('validate', async function () {
  const post = this as IPost;

  // Reading time estimation
  if (post.isModified('content')) {
    const words = post.content ? post.content.trim().split(/\s+/).length : 0;
    post.readingTime = Math.ceil(words / 200) || 1;
  }

  // Auto-slug generation
  if (post.isModified('title') && !post.slug) {
    let baseSlug = makeSlug(post.title);
    if (!baseSlug) baseSlug = 'post';

    let uniqueSlug = baseSlug;
    let counter = 1;
    const PostModel = post.constructor as Model<IPost>;

    // Check for uniqueness in the database (excluding current post if editing)
    while (await PostModel.findOne({ slug: uniqueSlug, _id: { $ne: post._id } })) {
      counter++;
      uniqueSlug = `${baseSlug}-${counter}`;
    }
    post.slug = uniqueSlug;
  }

  // Handle publishedAt date setting when transitioning status
  if (post.isModified('status') && post.status === 'published' && !post.publishedAt) {
    post.publishedAt = new Date();
  }
});

const Post: Model<IPost> = mongoose.models.Post || mongoose.model<IPost>('Post', PostSchema);

export default Post;
