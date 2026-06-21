import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import Post from '@/models/Post';
import Comment from '@/models/Comment';
import Category from '@/models/Category';
import Tag from '@/models/Tag';
import Bookmark from '@/models/Bookmark';
import Like from '@/models/Like';
import Notification from '@/models/Notification';

export async function GET() {
  try {
    await dbConnect();

    // 1. Clear database collections
    await Promise.all([
      User.deleteMany({}),
      Post.deleteMany({}),
      Comment.deleteMany({}),
      Category.deleteMany({}),
      Tag.deleteMany({}),
      Bookmark.deleteMany({}),
      Like.deleteMany({}),
      Notification.deleteMany({}),
    ]);

    // 2. Hash default passwords
    const salt = await bcrypt.genSalt(10);
    const adminPasswordHash = await bcrypt.hash('admin123', salt);
    const userPasswordHash = await bcrypt.hash('user123', salt);

    // 3. Create Admin Accounts
    const admins = await User.create([
      {
        username: 'neo_admin',
        email: 'neo@inkflow.ai',
        passwordHash: adminPasswordHash,
        displayName: 'Neo Matrix',
        bio: 'Chief System Architect at InkFlow AI. Keeping the code clean and the network secure.',
        avatar: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=neo',
        role: 'admin',
        socialLinks: { twitter: 'https://twitter.com/neo', github: 'https://github.com/neo' },
      },
      {
        username: 'trinity_sys',
        email: 'trinity@inkflow.ai',
        passwordHash: adminPasswordHash,
        displayName: 'Trinity V',
        bio: 'Security researcher and network operations lead. Running system checks.',
        avatar: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=trinity',
        role: 'admin',
        socialLinks: { twitter: 'https://twitter.com/trinity', github: 'https://github.com/trinity' },
      },
    ]);

    // 4. Create Demo Users (10 users)
    const usernames = [
      'cyber_punker', 'neon_dreamer', 'code_runner', 'pixel_chief', 'data_ghost',
      'circuit_breaker', 'vector_lord', 'syntax_error', 'quantum_coder', 'bit_shift'
    ];
    const displayNames = [
      'Johnny Mnemonic', 'Aria Chen', 'Case Gibson', 'Elian Wright', 'Molly Millions',
      'Kusanagi Motoko', 'Dexter Morgan', 'Clara Oswald', 'Sherlock Holmes', 'Bruce Wayne'
    ];
    const bios = [
      'Surviving the electronic grid, one line of code at a time.',
      'UX Designer exploring the intersection of neon light and dark interfaces.',
      'Fullstack dev. I debug in production and sip black coffee.',
      'Digital illustrator painting cyberpunk neon cityscapes.',
      'Data broker. Specialized in cryptography and zero-knowledge proofs.',
      'Hardware modder and software hacker. Breaking logic boards since 2018.',
      'Vector art enthusiast. obsessed with clean lines and responsive UIs.',
      'Just trying to compile my thoughts without throwing a segment fault.',
      'Exploring quantum computing and web development. The future is superpositional.',
      'Daytime developer, nighttime vigilante. Building apps for a better tomorrow.'
    ];

    const usersData = usernames.map((uname, index) => ({
      username: uname,
      email: `${uname}@gmail.com`,
      passwordHash: userPasswordHash,
      displayName: displayNames[index],
      bio: bios[index],
      avatar: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${uname}`,
      role: 'user' as const,
      socialLinks: {
        twitter: `https://twitter.com/${uname}`,
        github: `https://github.com/${uname}`,
      },
      readingStreak: {
        current: Math.floor(Math.random() * 8) + 1,
        lastReadDate: new Date(),
      }
    }));

    const users = await User.create(usersData);
    const allUsers = [...admins, ...users];

    // 5. Create Categories
    const categoriesData = [
      { name: 'Artificial Intelligence', slug: 'artificial-intelligence', description: 'Exploring Neural Networks, LLMs, and agentic systems.' },
      { name: 'Cyberpunk & Future', slug: 'cyberpunk-and-future', description: 'Neon aesthetics, cybernetics, tech-noir, and futuristic hardware.' },
      { name: 'Web Development', slug: 'web-development', description: 'Next.js, React, Tailwind, and database optimization.' },
      { name: 'Digital Design', slug: 'digital-design', description: 'Glassmorphic layouts, typography, micro-interactions, and visual layout.' },
    ];
    const categories = await Category.create(categoriesData);

    // 6. Create Tags
    const tagsData = [
      { name: 'Next.js', slug: 'nextjs' },
      { name: 'React', slug: 'react' },
      { name: 'Tailwind CSS', slug: 'tailwind' },
      { name: 'MongoDB', slug: 'mongodb' },
      { name: 'Cybernetics', slug: 'cybernetics' },
      { name: 'Philosophy', slug: 'philosophy' },
      { name: 'UX/UI Design', slug: 'ux-ui' },
      { name: 'Node.js', slug: 'nodejs' },
    ];
    const tags = await Tag.create(tagsData);

    // 7. Create Blog Posts (35 posts)
    const postsData = [];
    const postTitles = [
      'The Dawn of Agentic Coding: How AI is Reshaping Devs',
      'Designing for the Grid: Glassmorphism and Glowing Borders',
      'Mastering Tailwind v4: Exploring the Next Generation CSS Utility',
      'Cybernetic Augmentations: When Biology Meets Silicon',
      'Mongoose Performance Indexes: Stop Slowing Down Your API Routes',
      'The Philosophy of Tech-Noir: Why Cyberpunk Appeals to Us',
      'Next.js 15 App Router: Server Components Best Practices',
      'Zero Knowledge Proofs: Secure Data Exchange in Web Applications',
      'Vibrant Colors: Choosing Harmonious Palettes for Dark Mode UIs',
      'Autosaving Drafts: Building Resilient Editor States in React',
      'Reading Streak Algorithms: Increasing Engagement with Gamification',
      'Recursive React Components: Building Complex Threaded Comments',
      'Securing JWT Cookies: Preventing XSS Attacks in Fullstack Apps',
      'The Future of Rust in Web Tooling: Goodbye Babel, Hello Speed',
      'Interactive Micro-Animations: Delighting Users with Framer Motion',
      'Infinite Scroll in Next.js: How to Fetch Smoothly on Scroll',
      'Command Palette Design: Ctrl+K Shortcut for Power Users',
      'Mongoose Middleware: Syncing Likes Counters in High Load Apps',
      'How to Seed MongoDB Databases Efficiently: A Complete Guide',
      'The Ghost in the Machine: AI Consciousness and Ethics',
      'Designing Carbon Fiber Backgrounds for High-End Web Apps',
      'Hacking Local Dev Environments: Customizing PowerShell for Coding',
      'Making Responsive Card Grids that Wow at First Glance',
      'Drafts vs Published: Managing Content Pipelines in Next.js',
      'Understanding HTTP-Only Authentication in Modern JavaScript',
      'A Deep Dive into Cryptography: From Caesar Cipher to AES',
      'CSS Grid vs Flexbox: The Ultimate Cyberpunk Card Layout Showdown',
      'Optimizing Web Fonts: Say Goodbye to Layout Shifts',
      'Building Toast Notification Managers: Event-Driven UI Alerts',
      'How We Designed InkFlow AI: Aesthetics and Engineering',
      'The Psychology of Code: Why Simple is Always Better',
      'Websockets in Next.js API Routes: Realtime Collaboration Feasible?',
      'Bending Framer Motion: Layout Animations and LayoutId Magic',
      'Understanding MongoDB Aggregation: SQL Join vs Lookup Pipelines',
      'The Rise of the Neo-Developer: Code Generation and Beyond'
    ];

    const postSummaries = [
      'Discover how agentic AI systems are transitioning from autocomplete assistants to active developer partners.',
      'A practical guide to implementing backdrop blurs, glowing card shadows, and cyberpunk borders.',
      'Explore the compile-time CSS parser, the new theme engine, and color variables in Tailwind v4.',
      'Analyzing current developments in brain-computer interfaces (BCI) and prosthetic neural feedback loops.',
      'A hands-on guide to creating compound and index lookups in Mongoose to speed up API responses.',
      'Exploring the aesthetic and literary themes of tech-noir and why cybernetics and dark alleys capture the mind.',
      'Best practices for structuring routes, fetching data on the server, and utilizing client boundaries.',
      'A beginner-friendly guide to cryptography, zero-knowledge proofs, and secure authentication.',
      'How to style slate, zinc, and dark violet backdrops with high-contrast glowing neon highlights.',
      'Learn how to implement debounced local-storage backup layers for rich editors with recovery systems.',
      'How we gamified reading content to encourage users to write and read articles consistently.',
      'How to build nestable tree renders in React to handle infinite replies and comment threads.',
      'Why client-side tokens are vulnerable and how HTTP-only server cookies protect user data.',
      'Reviewing swc, rolldown, and the transition of core Javascript tools to Rust.',
      'Using framer-motion layout animations, hover states, and spring curves to delight your users.',
      'Building server action pagination and intersection observer triggers for post listings.',
      'Guidelines for developing keyboard-accessible command shortcuts for power navigation.',
      'Building pre-save and post-delete database hooks to increment and decrement like counters.',
      'A developer guide to writing script generators that create thousands of mock documents in seconds.',
      'Can neural nets actually achieve consciousness, and what ethics guide synthetic agents?',
      'Tutorial on using linear gradients and background sizing to build dark tech grids.',
      'How to install themes, aliases, and plugins to make your terminal a developer cockpit.',
      'Using aspect-ratio controls and hover zooms to create extremely engaging thumbnail grids.',
      'Structuring drafts, publish timers, and soft deletions for a modern CMS layout.',
      'A complete breakdown of cookies, headers, security, and CSRF protection.',
      'From ancient military codes to symmetric and asymmetric encryption principles.',
      'We compare layouts to see which handles neon card spacing and dynamic alignment best.',
      'How to preload, host, and render Outfit and Inter fonts without flashing unstyled text.',
      'Building an event-driven toast system using simple state managers for feedback.',
      'A behind-the-scenes look at the technical architecture and styling guidelines of InkFlow AI.',
      'Reflections on why developers tend to over-engineer solutions and how to maintain clarity.',
      'How to establish websocket servers or use third-party tools to fetch updates.',
      'Unveiling layout shifts and shared elements to build outstanding page transitions.',
      'A comparison of Mongo lookup stages and standard SQL join queries for data aggregation.',
      'How AI-assisted developers are changing the market and what skills remain crucial.'
    ];

    // Distribute posts among users, categories, and tags
    for (let i = 0; i < postTitles.length; i++) {
      const author = allUsers[i % allUsers.length];
      const category = categories[i % categories.length];
      
      // Shuffle tags and select 2-3
      const postTags = [
        tags[i % tags.length]._id,
        tags[(i + 2) % tags.length]._id
      ];

      const status: 'draft' | 'published' = i % 5 === 0 ? 'draft' : 'published';
      const views = Math.floor(Math.random() * 800) + 120;
      
      // Seed published date in the past
      const publishedAt = status === 'published' 
        ? new Date(Date.now() - (i * 24 * 60 * 60 * 1000) - (Math.random() * 12 * 60 * 60 * 1000))
        : undefined;

      postsData.push({
        title: postTitles[i],
        slug: '', // Will be generated in pre-save hook
        content: `## Introduction
This is a seed post for **${postTitles[i]}**. Cyberpunk is a subgenre of science fiction in a futuristic setting that tends to focus on a "combination of low-life and high tech," featuring futuristic technological and scientific achievements, such as artificial intelligence and cybernetics, juxtaposed with societal collapse, dystopian conditions, or decay.

### The Core Paradigm
InkFlow AI merges the dark grids of neon cities with clean markdown formats. When writing code, designers often prioritize visual hierarchies to direct the reader's eye:
\`\`\`typescript
const cyberpunk = {
  aesthetics: ['neon', 'chrome', 'dark', 'cyber-grid'],
  framerMotion: true,
  glassmorphism: 'blur(12px) border(1px white)',
};
console.log("InkFlow platform loaded: ", cyberpunk);
\`\`\`

> "Technology is a useful servant but a dangerous master." - Christian Lous Lange

### Section 2: Technical Breakdown
We focus on implementing optimized code blocks, clean typography, and fast layouts. This seed post represents real markdown content compiled on the server. You can modify, like, edit, delete, or comment on this content freely. Here are the core details:
1. **Next.js 15 App Router**: Server-side rendering ensures fast page loads and search engine optimization.
2. **MongoDB Mongoose**: The document database stores our user collections, comments, likes, and bookmarks.
3. **HTTP-only JWT Cookies**: Keeps authorization headers clean and prevents malicious scripts from scraping authorization cookies.

### Conclusion
We hope this seed data provides a rich canvas for verifying scrolling, editing, commenting, and user dashboard statistics. Enjoy the glowing neon colors!`,
        summary: postSummaries[i],
        coverImage: `https://picsum.photos/seed/${encodeURIComponent(postTitles[i])}/800/450`,
        author: author._id,
        status,
        category: category._id,
        tags: postTags,
        views,
        likesCount: 0, // updated dynamically when Likes are seeded
        isDeleted: false,
        publishedAt,
      });
    }

    const posts = await Post.create(postsData);

    // 8. Create Likes and Bookmarks
    const likesData = [];
    const bookmarksData = [];

    // Let's have random users like random posts
    for (let i = 0; i < posts.length; i++) {
      const post = posts[i];
      if (post.status !== 'published') continue;

      // Select 3 random users to like this post
      const likeUserIndices = new Set<number>();
      while (likeUserIndices.size < Math.min(3, users.length)) {
        likeUserIndices.add(Math.floor(Math.random() * users.length));
      }

      for (const idx of likeUserIndices) {
        const user = users[idx];
        
        // Add Like
        likesData.push({
          user: user._id,
          targetId: post._id as mongoose.Types.ObjectId,
          targetModel: 'Post' as const,
        });

        // Add Bookmark for 30% of cases
        if (Math.random() < 0.3) {
          bookmarksData.push({
            user: user._id,
            post: post._id,
          });
        }
      }
    }

    // Insert Likes (triggers post-save hook which increments likesCount on posts!)
    // Wait, since we are doing create(), Mongoose will call the post-save hooks!
    await Like.create(likesData);
    await Bookmark.create(bookmarksData);

    // 9. Create Nested Threaded Comments on a few posts
    const commentsData = [];
    const commentTexts = [
      'This is an incredibly detailed write-up. Learnt a lot about the theme implementation!',
      'Awesome! Was looking for an optimization guide for Mongoose indexes.',
      'Wait, can we use local storage backups along with server-side autosave database sync?',
      'Absolutely! Debouncing local storage writing is a lifesaver in browser crashes.',
      'Totally agree. Local storage saves the day when the network drops.',
      'Is Tailwind v4 backward compatible with v3 plugins?',
      'Yes, mostly, but some custom utilities need to be migrated to CSS properties.',
      'Excellent post. Love the cyberpunk UI mockup!',
      'Thanks! The animations feel extremely fluid.',
      'Great article, Johnny! Keep them coming.',
    ];

    // Seed comments on the first 5 published posts
    const targetPosts = posts.filter((p) => p.status === 'published').slice(0, 5);

    for (const post of targetPosts) {
      // Create top-level comment 1
      const comment1 = await Comment.create({
        post: post._id,
        author: users[Math.floor(Math.random() * users.length)]._id,
        content: commentTexts[Math.floor(Math.random() * commentTexts.length)],
        likesCount: 0,
        isDeleted: false,
      });

      // Create top-level comment 2
      const comment2 = await Comment.create({
        post: post._id,
        author: users[Math.floor(Math.random() * users.length)]._id,
        content: commentTexts[Math.floor(Math.random() * commentTexts.length)],
        likesCount: 0,
        isDeleted: false,
      });

      // Reply to comment 1
      const reply1 = await Comment.create({
        post: post._id,
        author: users[Math.floor(Math.random() * users.length)]._id,
        content: commentTexts[Math.floor(Math.random() * commentTexts.length)],
        parentComment: comment1._id,
        likesCount: 0,
        isDeleted: false,
      });

      // Nested reply to reply 1 (deep nesting)
      const reply2 = await Comment.create({
        post: post._id,
        author: users[Math.floor(Math.random() * users.length)]._id,
        content: commentTexts[Math.floor(Math.random() * commentTexts.length)],
        parentComment: reply1._id,
        likesCount: 0,
        isDeleted: false,
      });

      // Reply to comment 2
      await Comment.create({
        post: post._id,
        author: users[Math.floor(Math.random() * users.length)]._id,
        content: commentTexts[Math.floor(Math.random() * commentTexts.length)],
        parentComment: comment2._id,
        likesCount: 0,
        isDeleted: false,
      });
    }

    return NextResponse.json({
      message: 'Database seeded successfully',
      stats: {
        admins: admins.length,
        users: users.length,
        categories: categories.length,
        tags: tags.length,
        posts: posts.length,
        likes: likesData.length,
        bookmarks: bookmarksData.length,
        commentsCount: 25 // 5 posts * 5 comments each
      }
    });
  } catch (error: any) {
    console.error('Database seeding error:', error);
    return NextResponse.json({ error: 'Database seeding failed', details: error.message }, { status: 500 });
  }
}
