const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

const { queries, generateAvatarColor } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Session configuration
app.use(session({
  secret: 'nova-secret-key-2024-cosmic',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false,
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  }
}));

// Auth middleware
function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

// Optional auth - attaches user if logged in
function attachUser(req, res, next) {
  if (req.session.userId) {
    const session = queries.getSession.get(req.session.sessionId);
    if (session) {
      req.user = {
        id: session.user_id,
        username: session.username,
        display_name: session.display_name,
        avatar_url: session.avatar_url
      };
    }
  }
  next();
}

app.use(attachUser);

// ============ AUTH ROUTES ============

app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password, displayName } = req.body;

    if (!username || !email || !password || !displayName) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (username.length < 3 || username.length > 20) {
      return res.status(400).json({ error: 'Username must be 3-20 characters' });
    }

    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      return res.status(400).json({ error: 'Username can only contain letters, numbers, and underscores' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Check if user exists
    const existingEmail = queries.getUserByEmail.get(email);
    if (existingEmail) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const existingUsername = queries.getUserByUsername.get(username);
    if (existingUsername) {
      return res.status(400).json({ error: 'Username already taken' });
    }

    // Create user
    const passwordHash = bcrypt.hashSync(password, 10);
    const result = queries.createUser.run(username.toLowerCase(), email.toLowerCase(), passwordHash, displayName, '');

    // Create session
    const sessionId = uuidv4();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    queries.createSession.run(sessionId, result.lastInsertRowid, expiresAt.toISOString());

    req.session.sessionId = sessionId;
    req.session.userId = result.lastInsertRowid;

    const user = queries.getUserById.get(result.lastInsertRowid);

    res.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        display_name: user.display_name,
        avatar_url: user.avatar_url,
        bio: user.bio
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = queries.getUserByEmail.get(email.toLowerCase());
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const validPassword = bcrypt.compareSync(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Create session
    const sessionId = uuidv4();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    queries.createSession.run(sessionId, user.id, expiresAt.toISOString());

    req.session.sessionId = sessionId;
    req.session.userId = user.id;

    res.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        display_name: user.display_name,
        avatar_url: user.avatar_url,
        bio: user.bio
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  if (req.session.sessionId) {
    queries.deleteSession.run(req.session.sessionId);
  }
  req.session.destroy();
  res.json({ success: true });
});

app.get('/api/auth/me', (req, res) => {
  if (!req.session.userId) {
    return res.json({ user: null });
  }

  const user = queries.getUserById.get(req.session.userId);
  if (!user) {
    return res.json({ user: null });
  }

  const followerCount = queries.getFollowerCount.get(req.session.userId).count;
  const followingCount = queries.getFollowingCount.get(req.session.userId).count;
  const postCount = queries.getUserPostCount.get(req.session.userId).count;

  res.json({
    user: {
      id: user.id,
      username: user.username,
      display_name: user.display_name,
      avatar_url: user.avatar_url || '',
      bio: user.bio || '',
      follower_count: followerCount,
      following_count: followingCount,
      post_count: postCount
    }
  });
});

// ============ USER ROUTES ============

app.get('/api/users', (req, res) => {
  try {
    const { search } = req.query;
    let users;

    if (search) {
      users = queries.searchUsers.all(`%${search}%`, `%${search}%`);
    } else {
      users = queries.getAllUsers.all();
    }

    const currentUserId = req.session.userId;

    const usersWithStats = users.map(user => {
      const followerCount = queries.getFollowerCount.get(user.id).count;
      const followingCount = queries.getFollowingCount.get(user.id).count;
      const postCount = queries.getUserPostCount.get(user.id).count;
      const isFollowing = currentUserId ? queries.isFollowing.get(currentUserId, user.id) : null;

      return {
        ...user,
        follower_count: followerCount,
        following_count: followingCount,
        post_count: postCount,
        is_following: !!isFollowing
      };
    });

    res.json({ users: usersWithStats });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

app.get('/api/users/:id', (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const user = queries.getUserById.get(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const followerCount = queries.getFollowerCount.get(userId).count;
    const followingCount = queries.getFollowingCount.get(userId).count;
    const postCount = queries.getUserPostCount.get(userId).count;
    const isFollowing = req.session.userId ? queries.isFollowing.get(req.session.userId, userId) : null;
    const isOwnProfile = req.session.userId === userId;

    res.json({
      user: {
        ...user,
        follower_count: followerCount,
        following_count: followingCount,
        post_count: postCount,
        is_following: !!isFollowing,
        is_own_profile: isOwnProfile
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

app.put('/api/users/:id', requireAuth, (req, res) => {
  try {
    const userId = parseInt(req.params.id);

    if (req.session.userId !== userId) {
      return res.status(403).json({ error: 'Cannot edit another user\'s profile' });
    }

    const { displayName, bio, avatarUrl } = req.body;

    queries.updateUser.run(
      displayName || '',
      bio || '',
      avatarUrl || '',
      userId
    );

    const user = queries.getUserById.get(userId);

    res.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        display_name: user.display_name,
        avatar_url: user.avatar_url,
        bio: user.bio
      }
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

app.post('/api/users/:id/follow', requireAuth, (req, res) => {
  try {
    const followingId = parseInt(req.params.id);
    const followerId = req.session.userId;

    if (followerId === followingId) {
      return res.status(400).json({ error: 'Cannot follow yourself' });
    }

    const user = queries.getUserById.get(followingId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isFollowing = queries.isFollowing.get(followerId, followingId);

    if (isFollowing) {
      queries.unfollowUser.run(followerId, followingId);
    } else {
      queries.followUser.run(followerId, followingId);
    }

    const followerCount = queries.getFollowerCount.get(followingId).count;
    const followingCount = queries.getFollowingCount.get(followerId).count;

    res.json({
      success: true,
      is_following: !isFollowing,
      follower_count: followerCount,
      following_count: followingCount
    });
  } catch (error) {
    console.error('Follow error:', error);
    res.status(500).json({ error: 'Failed to update follow status' });
  }
});

app.get('/api/users/:id/followers', (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const followers = queries.getFollowers.all(userId);

    res.json({ followers });
  } catch (error) {
    console.error('Get followers error:', error);
    res.status(500).json({ error: 'Failed to fetch followers' });
  }
});

app.get('/api/users/:id/following', (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const following = queries.getFollowing.all(userId);

    res.json({ following });
  } catch (error) {
    console.error('Get following error:', error);
    res.status(500).json({ error: 'Failed to fetch following' });
  }
});

// ============ POST ROUTES ============

app.get('/api/posts', (req, res) => {
  try {
    const { type, userId } = req.query;
    const currentUserId = req.session.userId || 0;

    let posts;

    if (type === 'feed' && currentUserId) {
      posts = queries.getFeedPosts.all(currentUserId, currentUserId, currentUserId);
    } else if (userId) {
      posts = queries.getUserPosts.all(currentUserId, parseInt(userId));
    } else if (req.query.search) {
      posts = queries.searchPosts.all(currentUserId, `%${req.query.search}%`);
    } else {
      posts = queries.getAllPosts.all(currentUserId);
    }

    res.json({ posts });
  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

app.post('/api/posts', requireAuth, (req, res) => {
  try {
    const { content, imageUrl } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: 'Post content is required' });
    }

    if (content.length > 500) {
      return res.status(400).json({ error: 'Post content must be 500 characters or less' });
    }

    const result = queries.createPost.run(
      req.session.userId,
      content.trim(),
      imageUrl || ''
    );

    const post = queries.getPostById.get(req.session.userId, result.lastInsertRowid);

    res.json({ success: true, post });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ error: 'Failed to create post' });
  }
});

app.delete('/api/posts/:id', requireAuth, (req, res) => {
  try {
    const postId = parseInt(req.params.id);

    const result = queries.deletePost.run(postId, req.session.userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Post not found or unauthorized' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ error: 'Failed to delete post' });
  }
});

app.post('/api/posts/:id/like', requireAuth, (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    const userId = req.session.userId;

    const post = queries.getPostById.get(userId, postId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    if (post.is_liked) {
      queries.removeLike.run(userId, postId);
    } else {
      queries.addLike.run(userId, postId);
    }

    const updatedPost = queries.getPostById.get(userId, postId);

    res.json({
      success: true,
      is_liked: !!updatedPost.is_liked,
      like_count: updatedPost.like_count
    });
  } catch (error) {
    console.error('Like error:', error);
    res.status(500).json({ error: 'Failed to update like' });
  }
});

app.get('/api/posts/:id/likes', (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    const likes = queries.getPostLikes.all(postId);

    res.json({ likes });
  } catch (error) {
    console.error('Get likes error:', error);
    res.status(500).json({ error: 'Failed to fetch likes' });
  }
});

// ============ COMMENT ROUTES ============

app.get('/api/posts/:id/comments', (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    const comments = queries.getComments.all(postId);

    const commentsWithOwnership = comments.map(c => ({
      ...c,
      is_own: req.session.userId === c.user_id
    }));

    res.json({ comments: commentsWithOwnership });
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
});

app.post('/api/posts/:id/comments', requireAuth, (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: 'Comment content is required' });
    }

    if (content.length > 200) {
      return res.status(400).json({ error: 'Comment must be 200 characters or less' });
    }

    const result = queries.createComment.run(postId, req.session.userId, content.trim());

    const comments = queries.getComments.all(postId);
    const newComment = comments.find(c => c.id === result.lastInsertRowid);

    res.json({
      success: true,
      comment: {
        ...newComment,
        is_own: true
      }
    });
  } catch (error) {
    console.error('Create comment error:', error);
    res.status(500).json({ error: 'Failed to create comment' });
  }
});

app.delete('/api/comments/:id', requireAuth, (req, res) => {
  try {
    const commentId = parseInt(req.params.id);

    const result = queries.deleteComment.run(commentId, req.session.userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Comment not found or unauthorized' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

// ============ VIEW ENGINE ============

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.get('/', (req, res) => {
  res.render('index', {
    user: req.user || null
  });
});

// ============ START SERVER ============

app.listen(PORT, () => {
  console.log(`✨ NOVA is running at http://localhost:${PORT}`);
});