# InkFlow AI | Futuristic Cyberpunk Blogging Platform

InkFlow AI is a production-ready, feature-rich blogging platform built with Next.js (App Router), TypeScript, Mongoose/MongoDB, and Tailwind CSS. The design language is inspired by Medium, Dev.to, and Notion, augmented with a futuristic dark cyberpunk theme, neon accent highlights, glowing card components, and smooth micro-animations.

---

## ⚡ Tech Stack & Architecture

- **Frontend & Backend**: Next.js 15+ (App Router) + TypeScript
- **Styling**: Tailwind CSS v4 + Framer Motion (animations) + Lucide React (icons)
- **Database**: MongoDB with Mongoose (with compound performance indexes and text indexes)
- **Authentication**: JWT stored in secure HTTP-only cookies
- **Password Hashing**: `bcryptjs`
- **Social System**: Threaded comments, social likes counters, and bookmark reading lists
- **Analytics**: Personal creator dashboards (views, likes, comments stats) and administrative control decks
- **Development Shell**: Configured with strict TypeScript typings, route handlers, and automatic database connection caching

---

## 🚀 Standout Features

1. **Auto-Slug & Reading Time**: Automatic title slugification checking database uniqueness (auto-appends `-2`, `-3` etc. on duplicates) and reading time estimates based on word count.
2. **Soft Deletions**: Posts and comments are marked with `isDeleted: true` rather than being permanently destroyed, keeping sub-threads intact.
3. **Engagement-Based Trending Algorithm**: Homepage lists posts using a database-level aggregation pipeline:
   $$\text{Score} = \text{Views} + (\text{Likes} \times 5)$$
4. **Command Palette (`Ctrl+K`)**: Search tags and articles or execute system navigation instructions from anywhere using a keyboard shortcut.
5. **Autosave Recovery Layer**: The Markdown split editor saves your drafts locally every 4 seconds. If your browser crashes, it offers a recovery trigger on load.
6. **Reading Streaks Tracker**: Gamified user engagement tracking consecutive reading streaks (updated daily on visits to published posts).
7. **Social Notifications Tray**: Dropdown tray alerting creators of replies and likes, with "Mark all as read" sync.
8. **Admin Moderation Desk**: System admins can list users, toggle suspension statuses, and moderate posts/comments.

---

## ⚙️ Installation & Setup

### Prerequisites
- Node.js v20+ / NPM installed.
- A running MongoDB instance locally (`mongodb://127.0.0.1:27017/inkflow`) or an Atlas connection string.

### 1. Extract and Install Dependencies
Navigate to the project root directory and run:
```bash
npm install
```

### 2. Configure Environment Variables
A `.env.local` file has been created in the root directory. Adjust as necessary:
```env
MONGODB_URI=mongodb://127.0.0.1:27017/inkflow
JWT_SECRET=cyberpunk_neon_pulse_inkflow_ai_jwt_secret_key_2026_secure
NODE_ENV=development
```

### 3. Start Development Server
Boot up the Next.js dev server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Seed Database (Demo Data)
To populate the database with categories, tags, 12 accounts, 35 articles, and nestable replies instantly, open a browser window and visit:
👉 **[http://localhost:3000/api/seed](http://localhost:3000/api/seed)**

*(Alternatively, you can trigger this directly inside your Creator Dashboard by clicking the **"Seed Demo Data"** action button.)*

---

## 🔑 Default Accounts (Seeded)

The database seeding script creates the following accounts:

### Admin Accounts
- **Username**: `neo_admin`
- **Email**: `neo@inkflow.ai`
- **Password**: `admin123`

- **Username**: `trinity_sys`
- **Email**: `trinity@inkflow.ai`
- **Password**: `admin123`

### Demo User Accounts
- **Username**: `cyber_punker`, `neon_dreamer`, `code_runner`, `data_ghost` etc.
- **Password**: `user123` (for all 10 demo users)

---

## 📂 Project Directory Structure

```
inkflow-ai/
├── src/
│   ├── app/                      # Next.js App Router Pages & APIs
│   │   ├── api/                  # API routes (Auth, Posts, Likes, Comments, Search, Seed, Analytics)
│   │   ├── admin/                # Admin Panel Layout and Moderator Deck
│   │   ├── dashboard/            # Creator Deck Statistics & Posts Manager
│   │   ├── posts/                # Editor (/create, /[slug]/edit) and Details page (/[slug])
│   │   ├── profile/              # Public profile statistics (/[username])
│   │   ├── globals.css           # Tailwind v4 imports, Cyberpunk animations & Glassmorphism
│   │   └── layout.tsx            # Global Context bindings, glowing Navbar, and Toaster
│   ├── components/               # Custom UI Components
│   │   ├── CommandPalette.tsx    # Ctrl+K Navigation & Live Search Modal
│   │   ├── CommentSection.tsx    # Recursive Threaded Comment replies
│   │   ├── Editor.tsx            # Split Markdown editor with autosave recovery
│   │   ├── PostCard.tsx          # Neon scale hover thumbnail cards
│   │   ├── QuoteWidget.tsx       # Daily system quote box
│   │   └── HeroSection.tsx       # Cyberpunk grid landing header
│   ├── models/                   # Mongoose Database Schemas (User, Post, Comment, Category, Tag, Like, etc.)
│   ├── lib/                      # Core helpers
│   │   ├── db.ts                 # connection pool cacher
│   │   ├── auth.ts               # JWT helpers and HTTP-only cookie handlers
│   │   ├── middleware.ts         # checkAuth, checkAdmin, and rateLimiter helpers
│   │   └── utils.ts              # Date formats and custom markdown regex compiler
│   └── context/                  # React Context Wrappers (Auth, Theme, CommandPalette)
```
