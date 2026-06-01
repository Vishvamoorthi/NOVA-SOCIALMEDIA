const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const db = new Database(path.join(__dirname, 'nova.db'));

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    display_name TEXT NOT NULL,
    bio TEXT DEFAULT '',
    avatar_url TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    image_url TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS follows (
    follower_id INTEGER NOT NULL,
    following_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (follower_id, following_id),
    FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS likes (
    user_id INTEGER NOT NULL,
    post_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, post_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at DATETIME NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_posts_user ON posts(user_id);
  CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);
  CREATE INDEX IF NOT EXISTS idx_follows_follower ON follows(follower_id);
  CREATE INDEX IF NOT EXISTS idx_follows_following ON follows(following_id);
  CREATE INDEX IF NOT EXISTS idx_likes_post ON likes(post_id);
`);

// Helper function to generate avatar gradient
function generateAvatarColor(username) {
  const colors = [
    ['#8b5cf6', '#6366f1'],
    ['#06b6d4', '#0891b2'],
    ['#f472b6', '#ec4899'],
    ['#10b981', '#059669'],
    ['#f59e0b', '#d97706'],
    ['#ef4444', '#dc2626'],
    ['#6366f1', '#4f46e5'],
    ['#14b8a6', '#0d9488']
  ];
  const hash = username.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return colors[hash % colors.length];
}

// User queries
const queries = {
  // Users
  createUser: db.prepare(`
    INSERT INTO users (username, email, password_hash, display_name, bio)
    VALUES (?, ?, ?, ?, ?)
  `),

  getUserById: db.prepare(`
    SELECT id, username, email, display_name, bio, avatar_url, created_at
    FROM users WHERE id = ?
  `),

  getUserByUsername: db.prepare(`
    SELECT id, username, email, display_name, bio, avatar_url, created_at
    FROM users WHERE username = ?
  `),

  getUserByEmail: db.prepare(`
    SELECT id, username, email, password_hash, display_name, bio, avatar_url, created_at
    FROM users WHERE email = ?
  `),

  updateUser: db.prepare(`
    UPDATE users SET display_name = ?, bio = ?, avatar_url = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `),

  searchUsers: db.prepare(`
    SELECT id, username, display_name, bio, avatar_url
    FROM users
    WHERE username LIKE ? OR display_name LIKE ?
    LIMIT 20
  `),

  getAllUsers: db.prepare(`
    SELECT id, username, display_name, bio, avatar_url, created_at
    FROM users ORDER BY created_at DESC LIMIT 50
  `),

  // Follows
  followUser: db.prepare(`
    INSERT OR IGNORE INTO follows (follower_id, following_id) VALUES (?, ?)
  `),

  unfollowUser: db.prepare(`
    DELETE FROM follows WHERE follower_id = ? AND following_id = ?
  `),

  isFollowing: db.prepare(`
    SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?
  `),

  getFollowers: db.prepare(`
    SELECT u.id, u.username, u.display_name, u.bio, u.avatar_url
    FROM users u
    JOIN follows f ON f.follower_id = u.id
    WHERE f.following_id = ?
    ORDER BY f.created_at DESC
  `),

  getFollowing: db.prepare(`
    SELECT u.id, u.username, u.display_name, u.bio, u.avatar_url
    FROM users u
    JOIN follows f ON f.following_id = u.id
    WHERE f.follower_id = ?
    ORDER BY f.created_at DESC
  `),

  getFollowerCount: db.prepare(`
    SELECT COUNT(*) as count FROM follows WHERE following_id = ?
  `),

  getFollowingCount: db.prepare(`
    SELECT COUNT(*) as count FROM follows WHERE follower_id = ?
  `),

  // Posts
  createPost: db.prepare(`
    INSERT INTO posts (user_id, content, image_url) VALUES (?, ?, ?)
  `),

  getPostById: db.prepare(`
    SELECT p.*, u.username, u.display_name, u.avatar_url,
           (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as like_count,
           (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
           (SELECT COUNT(*) FROM likes WHERE post_id = p.id AND user_id = ?) as is_liked
    FROM posts p
    JOIN users u ON p.user_id = u.id
    WHERE p.id = ?
  `),

  deletePost: db.prepare(`DELETE FROM posts WHERE id = ? AND user_id = ?`),

  getUserPosts: db.prepare(`
    SELECT p.*, u.username, u.display_name, u.avatar_url,
           (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as like_count,
           (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
           (SELECT COUNT(*) FROM likes WHERE post_id = p.id AND user_id = ?) as is_liked
    FROM posts p
    JOIN users u ON p.user_id = u.id
    WHERE p.user_id = ?
    ORDER BY p.created_at DESC
  `),

  getFeedPosts: db.prepare(`
    SELECT p.*, u.username, u.display_name, u.avatar_url,
           (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as like_count,
           (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
           (SELECT COUNT(*) FROM likes WHERE post_id = p.id AND user_id = ?) as is_liked
    FROM posts p
    JOIN users u ON p.user_id = u.id
    WHERE p.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?)
       OR p.user_id = ?
    ORDER BY p.created_at DESC
    LIMIT 50
  `),

  getAllPosts: db.prepare(`
    SELECT p.*, u.username, u.display_name, u.avatar_url,
           (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as like_count,
           (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
           (SELECT COUNT(*) FROM likes WHERE post_id = p.id AND user_id = ?) as is_liked
    FROM posts p
    JOIN users u ON p.user_id = u.id
    ORDER BY p.created_at DESC
    LIMIT 50
  `),

  getUserPostCount: db.prepare(`
    SELECT COUNT(*) as count FROM posts WHERE user_id = ?
  `),

  searchPosts: db.prepare(`
    SELECT p.*, u.username, u.display_name, u.avatar_url,
           (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as like_count,
           (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
           (SELECT COUNT(*) FROM likes WHERE post_id = p.id AND user_id = ?) as is_liked
    FROM posts p
    JOIN users u ON p.user_id = u.id
    WHERE p.content LIKE ?
    ORDER BY p.created_at DESC
    LIMIT 20
  `),

  // Likes
  addLike: db.prepare(`INSERT OR IGNORE INTO likes (user_id, post_id) VALUES (?, ?)`),
  removeLike: db.prepare(`DELETE FROM likes WHERE user_id = ? AND post_id = ?`),
  
  getPostLikes: db.prepare(`
    SELECT u.id, u.username, u.display_name, u.avatar_url
    FROM users u
    JOIN likes l ON l.user_id = u.id
    WHERE l.post_id = ?
    ORDER BY l.created_at DESC
  `),

  // Comments
  createComment: db.prepare(`
    INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)
  `),

  getComments: db.prepare(`
    SELECT c.*, u.username, u.display_name, u.avatar_url
    FROM comments c
    JOIN users u ON c.user_id = u.id
    WHERE c.post_id = ?
    ORDER BY c.created_at ASC
  `),

  deleteComment: db.prepare(`DELETE FROM comments WHERE id = ? AND user_id = ?`),

  // Sessions
  createSession: db.prepare(`
    INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)
  `),

  getSession: db.prepare(`
    SELECT s.*, u.id as user_id, u.username, u.display_name, u.avatar_url
    FROM sessions s
    JOIN users u ON s.user_id = u.id
    WHERE s.id = ? AND s.expires_at > datetime('now')
  `),

  deleteSession: db.prepare(`DELETE FROM sessions WHERE id = ?`),

  cleanExpiredSessions: db.prepare(`DELETE FROM sessions WHERE expires_at < datetime('now')`)
};

// Seed data function
function seedDatabase() {
  const existingUsers = db.prepare('SELECT COUNT(*) as count FROM users').get();
  if (existingUsers.count > 0) return;

  const password = bcrypt.hashSync('password123', 10);

  // Create demo users
  const stellar = queries.createUser.run(
    'stellar', 'stellar@nova.space', password,
    'Stellar', 'Explorer of the cosmos. Science fiction enthusiast. 🚀'
  );
  const cosmic = queries.createUser.run(
    'cosmic', 'cosmic@nova.space', password,
    'Cosmic', 'Digital artist crafting dreams into reality. Paint the impossible.'
  );
  const nebula = queries.createUser.run(
    'nebula', 'nebula@nova.space', password,
    'Nebula', 'Music producer. Sound designer. Frequency curator. 🎵'
  );

  // Set up follows
  queries.followUser.run(cosmic.lastInsertRowid, stellar.lastInsertRowid);
  queries.followUser.run(nebula.lastInsertRowid, stellar.lastInsertRowid);
  queries.followUser.run(nebula.lastInsertRowid, cosmic.lastInsertRowid);

  // Create demo posts
  const post1 = queries.createPost.run(
    stellar.lastInsertRowid,
    'The stars are not just distant suns—they are time machines. When we look at Andromeda, we see light that traveled 2.5 million years to reach our eyes. We are literally watching the past unfold across the cosmos. ✨',
    ''
  );

  const post2 = queries.createPost.run(
    cosmic.lastInsertRowid,
    'New piece inspired by nebulae formations. The way colors blend and separate in deep space... it\'s like watching a canvas paint itself. Here\'s a sneak peek of "Supernova Dreams" 🎨',
    'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=800'
  );

  const post3 = queries.createPost.run(
    nebula.lastInsertRowid,
    'Dropped a new ambient track called "Event Horizon" - created entirely from synthesized sounds and field recordings from the city. Sometimes the best melodies come from unexpected places. Listen with headphones for the full experience 🎧',
    ''
  );

  const post4 = queries.createPost.run(
    stellar.lastInsertRowid,
    'Just finished reading "Project Hail Mary" by Andy Weir. If you love hard sci-fi with heart, this one hits different. The science is solid, the protagonist is lovable, and the story will keep you up past your bedtime. 📚',
    ''
  );

  const post5 = queries.createPost.run(
    cosmic.lastInsertRowid,
    'Commission season is open! I\'m taking on 5 character design projects this month. DM me if you want to bring your imagination to life. Current queue: 2/5 filled. 🌟',
    ''
  );

  const post6 = queries.createPost.run(
    nebula.lastInsertRowid,
    'Hot take: The best music production happens between midnight and 4 AM. There\'s something about those hours where the world is quiet and the ideas flow freely. Who else is a night owl producer? 🌙',
    ''
  );

  const post7 = queries.createPost.run(
    stellar.lastInsertRowid,
    'Fun fact: There\'s a gas cloud in the constellation Orion that\'s so massive it could make 60 billion suns. We call it the Orion Nebula, and it\'s visible to the naked eye from a dark sky location. Go outside tonight and look up—you\'re looking at a stellar nursery. 🔭',
    ''
  );

  const post8 = queries.createPost.run(
    cosmic.lastInsertRowid,
    'Process video of the new piece dropping tomorrow. 47 layers, 8 hours of work, and countless cups of coffee. Art takes time, but the journey is where the magic happens ☕🎨',
    'https://images.unsplash.com/photo-1549490349-8643362247b5?w=800'
  );

  // Add some likes
  queries.addLike.run(cosmic.lastInsertRowid, post1.lastInsertRowid);
  queries.addLike.run(nebula.lastInsertRowid, post1.lastInsertRowid);
  queries.addLike.run(stellar.lastInsertRowid, post2.lastInsertRowid);
  queries.addLike.run(nebula.lastInsertRowid, post2.lastInsertRowid);
  queries.addLike.run(stellar.lastInsertRowid, post3.lastInsertRowid);
  queries.addLike.run(cosmic.lastInsertRowid, post3.lastInsertRowid);
  queries.addLike.run(cosmic.lastInsertRowid, post4.lastInsertRowid);
  queries.addLike.run(stellar.lastInsertRowid, post5.lastInsertRowid);
  queries.addLike.run(nebula.lastInsertRowid, post7.lastInsertRowid);
  queries.addLike.run(cosmic.lastInsertRowid, post7.lastInsertRowid);

  // Add some comments
  queries.createComment.run(
    post1.lastInsertRowid, cosmic.lastInsertRowid,
    'This is beautifully put. Makes me feel so small and yet so connected to the universe at the same time.'
  );

  queries.createComment.run(
    post1.lastInsertRowid, nebula.lastInsertRowid,
    'I love this perspective. Every time I look at the night sky now I think about all the time travel happening above my head.'
  );

  queries.createComment.run(
    post2.lastInsertRowid, stellar.lastInsertRowid,
    'The colors in this are absolutely stunning! What tools do you use?'
  );

  queries.createComment.run(
    post2.lastInsertRowid, nebula.lastInsertRowid,
    'This would make an amazing album cover. The cosmic aesthetic is on point!'
  );

  queries.createComment.run(
    post3.lastInsertRowid, stellar.lastInsertRowid,
    'Gave it a listen - the soundscape is incredible. That bass drop at 2:30 is chef\'s kiss.'
  );

  queries.createComment.run(
    post4.lastInsertRowid, cosmic.lastInsertRowid,
    'Adding this to my reading list immediately! Thanks for the recommendation.'
  );

  queries.createComment.run(
    post7.lastInsertRowid, cosmic.lastInsertRowid,
    'Heading outside tonight just because of this post. thank you for the reminder to look up!'
  );

  queries.createComment.run(
    post7.lastInsertRowid, nebula.lastInsertRowid,
    'The Orion Nebula is what got me into astronomy as a kid. Still remember the first time I saw it through binoculars.'
  );

  console.log('Database seeded with demo data');
}

// Initialize database
seedDatabase();

// Clean expired sessions periodically
setInterval(() => {
  queries.cleanExpiredSessions.run();
}, 3600000); // Every hour

module.exports = {
  db,
  queries,
  generateAvatarColor
};