# NOVA — Social Media Platform Specification

## 1. Concept & Vision

NOVA is a sleek, space-inspired social networking platform where connections feel like discovering new galaxies. The experience combines the intimacy of close-knit communities with the excitement of exploring new content. Dark, cosmic aesthetics with vibrant neon accents create a modern, premium feel that stands apart from typical social platforms.

## 2. Design Language

### Aesthetic Direction
Cosmic dark theme with aurora-like gradient accents. Think: a sleek space station's social hub — dark, sophisticated, with pops of electric color.

### Color Palette
- **Primary Background**: `#0a0a0f` (deep space black)
- **Secondary Background**: `#12121a` (card surfaces)
- **Tertiary Background**: `#1a1a25` (hover states, borders)
- **Primary Accent**: `#8b5cf6` (violet — main actions)
- **Secondary Accent**: `#06b6d4` (cyan — highlights, links)
- **Tertiary Accent**: `#f472b6` (pink — likes, hearts)
- **Success**: `#10b981` (emerald — follows, online)
- **Text Primary**: `#f1f5f9` (near-white)
- **Text Secondary**: `#94a3b8` (muted slate)
- **Text Tertiary**: `#64748b` (dim text)

### Typography
- **Headings**: `'Space Grotesk', sans-serif` — geometric, modern
- **Body**: `'DM Sans', sans-serif` — clean, highly readable
- **Monospace/Stats**: `'JetBrains Mono', monospace` — for numbers, timestamps

### Spatial System
- Base unit: 8px
- Card padding: 24px
- Section gaps: 32px
- Border radius: 12px (cards), 8px (buttons), 9999px (avatars, pills)

### Motion Philosophy
- Page transitions: 300ms ease-out fade + slide
- Button interactions: 150ms scale + background shift
- Card hover: 200ms subtle lift with box-shadow bloom
- Staggered list reveals: 50ms delay between items
- Like animation: 400ms elastic scale with particle burst
- Follow button: 300ms morph between states

### Visual Assets
- **Icons**: Phosphor Icons (thin variant) via CDN
- **Avatars**: Generated gradients for default avatars, with initials
- **Decorative**: Subtle star field background pattern, gradient orbs for visual interest
- **Empty states**: Custom inline SVG illustrations

## 3. Layout & Structure

### Overall Architecture
```
┌─────────────────────────────────────────────────────────────┐
│  Navigation Bar (fixed top)                                 │
│  [Logo] [Search] [Nav Icons] [User Menu]                    │
├────────────────────────┬────────────────────────────────────┤
│                        │                                    │
│  Left Sidebar          │  Main Content Area                 │
│  - User Profile Card   │  - Feed / Profile / Explore        │
│  - Quick Stats         │                                    │
│  - Navigation Links    │                                    │
│                        │                                    │
│                        ├────────────────────────────────────┤
│                        │  Right Sidebar (contextual)        │
│                        │  - Who to follow                   │
│                        │  - Trending topics                 │
└────────────────────────┴────────────────────────────────────┘
```

### Page Structure

**Feed Page (Home)**
- Compose post box (prominent, always visible)
- Infinite scroll feed of posts
- Each post shows: author info, content, media, like/comment/share actions, comment thread

**Profile Page**
- Header banner with gradient + avatar overlay
- Bio section with stats (posts, followers, following)
- Tab navigation: Posts | Likes | Followers | Following
- Grid/list of user's content

**Explore Page**
- Search bar with filters
- Trending posts carousel
- Suggested users section
- Category-based discovery

### Responsive Strategy
- Desktop (>1200px): Three-column layout
- Tablet (768-1200px): Two-column, sidebar collapsible
- Mobile (<768px): Single column, bottom navigation bar

## 4. Features & Interactions

### Authentication
- Simple session-based auth (username/password)
- Register with username, email, password, display name
- Login persists via session cookie
- Demo accounts for testing (3 pre-seeded users)

### User Profiles
- Avatar (generated gradient with initials or custom URL)
- Display name and @username
- Bio text (280 char max)
- Stats: post count, follower count, following count
- Edit profile modal (bio only for MVP)
- Follow/Unfollow button on other profiles

### Posts
- Text content (500 char max)
- Optional image URL
- Timestamp (relative: "2h ago", "3d ago")
- Like count, comment count
- Delete own posts
- Posts appear in reverse chronological order

### Comments
- Nested under posts (single level for simplicity)
- Text content (200 char max)
- Timestamp
- Delete own comments
- Real-time count update on post

### Like System
- Toggle like on any post
- Animated heart burst on like
- Persists across sessions
- Shows total count on post card

### Follow System
- Follow/Unfollow any user
- Follower/Following counts update in real-time
- "Following" feed shows posts from followed users
- Profile shows follower list and following list

### Search
- Search users by name or username
- Search posts by content (partial match)
- Results show in dropdown or dedicated page

## 5. Component Inventory

### Navigation Bar
- **Default**: Dark background, subtle bottom border
- **Logo**: "NOVA" text with gradient accent
- **Search**: Pill-shaped input with icon, expands on focus
- **Nav icons**: Home, Explore, Notifications (bell with count badge), Messages
- **User menu**: Avatar dropdown with Profile, Settings, Logout

### Post Card
- **Default**: Dark card with subtle border, rounded corners
- **Hover**: Slight lift, border glow
- **Header**: Avatar + name + username + timestamp + more menu (...)
- **Content**: Text with link detection, optional image below
- **Actions**: Like (heart), Comment (chat bubble), Share
- **Liked state**: Heart fills pink, count updates
- **Comments section**: Collapsed by default, "View X comments" link

### Comment Item
- **Compact**: Avatar + name + text + timestamp inline
- **Own comments**: Show delete option on hover

### User Card (Sidebar)
- **Avatar**: 48px circle with gradient background
- **Name**: Bold, primary text color
- **Username**: Secondary text, @ prefix
- **Follow button**: Violet pill, transitions to "Following" on click

### Compose Box
- **Default**: Bordered textarea with placeholder
- **Focus**: Violet border glow, character count appears
- **Submit button**: Disabled when empty, enabled on input

### Follow Button
- **Default (not following)**: Outlined violet button
- **Hover**: Filled violet background
- **Following**: Filled green with checkmark, "Following" text
- **Hover (while following)**: Turns red "Unfollow"

### Profile Header
- **Banner**: 200px height, gradient background (unique per user)
- **Avatar**: 120px, centered overlap on banner
- **Stats row**: Centered, monospace numbers
- **Bio**: Below avatar, centered, max 160 chars

## 6. Technical Approach

### Stack
- **Backend**: Node.js with Express.js
- **Frontend**: Vanilla HTML/CSS/JavaScript (single-page app pattern)
- **Database**: SQLite via better-sqlite3 (simple, file-based, no setup)
- **Templating**: EJS for server-rendered pages with embedded JS for interactivity

### API Design

**Authentication**
```
POST /api/auth/register    - Create account
POST /api/auth/login       - Login, set session
POST /api/auth/logout      - Clear session
GET  /api/auth/me          - Get current user
```

**Users**
```
GET  /api/users            - List users (with search)
GET  /api/users/:id        - Get user profile
PUT  /api/users/:id        - Update profile
POST /api/users/:id/follow - Follow user
DELETE /api/users/:id/follow - Unfollow user
GET  /api/users/:id/followers - Get followers list
GET  /api/users/:id/following - Get following list
```

**Posts**
```
GET  /api/posts            - Feed (followed users' posts)
POST /api/posts            - Create post
DELETE /api/posts/:id      - Delete own post
GET  /api/posts/user/:id   - User's posts
POST /api/posts/:id/like   - Toggle like
GET  /api/posts/:id/likes  - Who liked post
```

**Comments**
```
GET  /api/posts/:id/comments - Get comments for post
POST /api/posts/:id/comments - Add comment
DELETE /api/comments/:id     - Delete own comment
```

### Data Model

**User**
```javascript
{
  id: INTEGER PRIMARY KEY,
  username: TEXT UNIQUE,
  email: TEXT UNIQUE,
  password_hash: TEXT,
  display_name: TEXT,
  bio: TEXT,
  avatar_url: TEXT,
  created_at: DATETIME,
  updated_at: DATETIME
}
```

**Post**
```javascript
{
  id: INTEGER PRIMARY KEY,
  user_id: INTEGER FOREIGN KEY,
  content: TEXT,
  image_url: TEXT,
  created_at: DATETIME,
  updated_at: DATETIME
}
```

**Comment**
```javascript
{
  id: INTEGER PRIMARY KEY,
  post_id: INTEGER FOREIGN KEY,
  user_id: INTEGER FOREIGN KEY,
  content: TEXT,
  created_at: DATETIME
}
```

**Follow**
```javascript
{
  follower_id: INTEGER FOREIGN KEY,
  following_id: INTEGER FOREIGN KEY,
  created_at: DATETIME,
  PRIMARY KEY (follower_id, following_id)
}
```

**Like**
```javascript
{
  user_id: INTEGER FOREIGN KEY,
  post_id: INTEGER FOREIGN KEY,
  created_at: DATETIME,
  PRIMARY KEY (user_id, post_id)
}
```

**Session**
```javascript
{
  id: TEXT PRIMARY KEY,
  user_id: INTEGER FOREIGN KEY,
  expires_at: DATETIME
}
```

### Session Management
- Cookie-based sessions (express-session)
- Session ID stored in httpOnly cookie
- 7-day expiration, refreshed on activity

### File Structure
```
/home/user/nova/
├── package.json
├── server.js           # Express app entry
├── database.js         # SQLite setup + queries
├── routes/
│   ├── auth.js
│   ├── users.js
│   ├── posts.js
│   └── comments.js
├── public/
│   ├── css/
│   │   └── styles.css
│   └── js/
│       ├── app.js      # Main SPA logic
│       ├── api.js      # API client
│       └── components.js # UI components
├── views/
│   ├── layout.ejs      # Base template
│   ├── index.ejs       # Main page
│   └── components/     # EJS partials
└── nova.db             # SQLite database
```

## 7. Demo Accounts

Pre-seeded users for testing:
1. **Stellar** (@stellar) - Science fiction enthusiast, 12 followers
2. **Cosmic** (@cosmic) - Artist, follows Stellar, 8 followers
3. **Nebula** (@nebula) - Music producer, follows both, 5 followers

Seed posts and interactions to demonstrate all features.