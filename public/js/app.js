// NOVA Main Application

const App = {
  currentUser: null,
  currentView: 'feed',
  viewedProfileId: null,

  // Initialize app
  async init() {
    // Check if user is logged in
    try {
      const { user } = await API.getCurrentUser();
      this.currentUser = user;
    } catch (error) {
      this.currentUser = null;
    }

    // Set up event listeners
    this.setupEventListeners();

    // Render initial view
    await this.renderView();

    // Start cleanup of expired menus
    setInterval(() => {
      document.querySelectorAll('.post-menu-dropdown.active, .user-dropdown.active').forEach(el => {
        // Will be managed by clicks outside
      });
    }, 1000);
  },

  // Set up global event listeners
  setupEventListeners() {
    // Close menus on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.post-menu-dropdown') && !e.target.closest('.post-menu-btn')) {
        document.querySelectorAll('.post-menu-dropdown.active').forEach(menu => {
          menu.classList.remove('active');
        });
      }

      if (!e.target.closest('.user-dropdown') && !e.target.closest('.user-avatar-btn')) {
        document.querySelectorAll('.user-dropdown.active').forEach(dropdown => {
          dropdown.classList.remove('active');
        });
      }
    });

    // Search input
    const searchInput = document.getElementById('search-input');
    let searchTimeout;
    searchInput?.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        this.handleSearch(e.target.value);
      }, 300);
    });

    // Navbar navigation
    document.getElementById('nav-home')?.addEventListener('click', () => this.navigateToFeed());
    document.getElementById('nav-explore')?.addEventListener('click', () => this.navigateToExplore());
    document.getElementById('nav-profile')?.addEventListener('click', () => {
      if (this.currentUser) this.navigateToProfile(this.currentUser.id);
    });

    // User dropdown
    document.querySelector('.user-avatar-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      document.querySelector('.user-dropdown')?.classList.toggle('active');
    });

    // Logout
    document.getElementById('logout-btn')?.addEventListener('click', () => this.logout());

    // Auth modals
    document.getElementById('show-login')?.addEventListener('click', () => this.showLoginModal());
    document.getElementById('show-register')?.addEventListener('click', () => this.showRegisterModal());
    document.getElementById('login-close')?.addEventListener('click', () => Components.closeModals());
    document.getElementById('register-close')?.addEventListener('click', () => Components.closeModals());

    // Login form
    document.getElementById('login-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleLogin();
    });

    // Register form
    document.getElementById('register-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleRegister();
    });

    // Edit profile form
    document.getElementById('edit-profile-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleEditProfile();
    });

    // Compose form
    document.getElementById('compose-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleCreatePost();
    });

    // Compose textarea
    const composeTextarea = document.getElementById('compose-content');
    composeTextarea?.addEventListener('input', (e) => {
      const charCount = document.getElementById('char-count');
      const submitBtn = document.getElementById('compose-submit');
      const count = e.target.value.length;

      charCount.textContent = `${count}/500`;
      charCount.className = 'char-count';
      if (count > 450) charCount.classList.add('warning');
      if (count >= 500) charCount.classList.add('danger');

      submitBtn.disabled = count === 0 || count > 500;
    });

    // Close modals on overlay click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) Components.closeModals();
      });
    });
  },

  // Render current view
  async renderView() {
    this.updateNavbar();
    this.updateSidebar();

    const mainContent = document.getElementById('main-content');

    switch (this.currentView) {
      case 'profile':
        await this.renderProfile();
        break;
      case 'explore':
        await this.renderExplore();
        break;
      default:
        await this.renderFeed();
    }

    this.updateRightSidebar();
  },

  // Update navbar based on auth state
  updateNavbar() {
    const navRight = document.getElementById('nav-right');
    const composeBox = document.getElementById('compose-box');

    if (this.currentUser) {
      navRight.innerHTML = `
        <button class="nav-icon-btn" onclick="App.navigateToFeed()" title="Home">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"></path>
            <polyline points="9 22 9 12 15 12 15 22"></polyline>
          </svg>
        </button>
        <button class="nav-icon-btn" onclick="App.navigateToExplore()" title="Explore">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"></circle>
            <path d="M21 21l-4.35-4.35"></path>
          </svg>
        </button>
        <button class="user-avatar-btn" onclick="App.toggleUserDropdown()">
          ${Components.getInitials(this.currentUser.display_name)}
        </button>
        <div class="user-dropdown" id="user-dropdown">
          <div class="user-dropdown-item" onclick="App.navigateToProfile(${this.currentUser.id})">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            Profile
          </div>
          <div class="user-dropdown-divider"></div>
          <div class="user-dropdown-item" id="logout-btn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
            Log out
          </div>
        </div>
      `;

      composeBox?.classList.remove('hidden');
    } else {
      navRight.innerHTML = `
        <button class="btn btn-secondary btn-sm" id="show-login">Log in</button>
        <button class="btn btn-primary btn-sm" id="show-register">Sign up</button>
      `;

      composeBox?.classList.add('hidden');

      // Re-bind auth buttons
      setTimeout(() => {
        document.getElementById('show-login')?.addEventListener('click', () => this.showLoginModal());
        document.getElementById('show-register')?.addEventListener('click', () => this.showRegisterModal());
      }, 0);
    }
  },

  // Update left sidebar
  updateSidebar() {
    const sidebar = document.getElementById('left-sidebar');

    if (this.currentUser) {
      sidebar.innerHTML = `
        <div class="sidebar-profile-card">
          <div class="sidebar-avatar" style="${Components.getAvatarStyle(this.currentUser.username)}">
            ${Components.getInitials(this.currentUser.display_name)}
          </div>
          <div class="sidebar-profile-name">${this.currentUser.display_name}</div>
          <div class="sidebar-profile-username">@${this.currentUser.username}</div>
          <div class="sidebar-stats">
            <div class="sidebar-stat" onclick="App.navigateToProfile(${this.currentUser.id})">
              <div class="sidebar-stat-value">${this.currentUser.post_count || 0}</div>
              <div class="sidebar-stat-label">Posts</div>
            </div>
            <div class="sidebar-stat" onclick="App.showFollowers(${this.currentUser.id})">
              <div class="sidebar-stat-value">${this.currentUser.follower_count || 0}</div>
              <div class="sidebar-stat-label">Followers</div>
            </div>
            <div class="sidebar-stat" onclick="App.showFollowing(${this.currentUser.id})">
              <div class="sidebar-stat-value">${this.currentUser.following_count || 0}</div>
              <div class="sidebar-stat-label">Following</div>
            </div>
          </div>
        </div>
        <nav class="sidebar-nav">
          <div class="sidebar-nav-item ${this.currentView === 'feed' ? 'active' : ''}" onclick="App.navigateToFeed()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
            Home
          </div>
          <div class="sidebar-nav-item ${this.currentView === 'explore' ? 'active' : ''}" onclick="App.navigateToExplore()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"></circle>
              <path d="M21 21l-4.35-4.35"></path>
            </svg>
            Explore
          </div>
          <div class="sidebar-nav-item" onclick="App.showFollowers(${this.currentUser.id})">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"></path>
            </svg>
            Followers
          </div>
          <div class="sidebar-nav-item" onclick="App.showFollowing(${this.currentUser.id})">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"></path>
            </svg>
            Following
          </div>
        </nav>
      `;
    } else {
      sidebar.innerHTML = `
        <div class="sidebar-section">
          <div class="empty-state">
            <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            <h3 class="empty-state-title">Welcome to NOVA</h3>
            <p class="empty-state-text">Connect with cosmic minds and share your universe.</p>
            <button class="btn btn-primary" onclick="App.showRegisterModal()">Get started</button>
          </div>
        </div>
      `;
    }
  },

  // Update right sidebar
  async updateRightSidebar() {
    const rightSidebar = document.getElementById('right-sidebar');

    if (!this.currentUser) {
      rightSidebar.innerHTML = `
        <div class="sidebar-section">
          <h3 class="sidebar-section-title">About NOVA</h3>
          <p style="color: var(--text-secondary); font-size: 0.85rem; line-height: 1.6;">
            A cosmic social platform where connections feel like discovering new galaxies.
          </p>
        </div>
      `;
      return;
    }

    try {
      // Get suggested users (not following)
      const { users } = await API.getUsers();
      const suggestions = users
        .filter(u => u.id !== this.currentUser.id && !u.is_following)
        .slice(0, 4);

      rightSidebar.innerHTML = `
        <div class="sidebar-section">
          <h3 class="sidebar-section-title">Who to follow</h3>
          <div class="user-suggestion-list">
            ${suggestions.length ? suggestions.map(u => Components.userCard(u)).join('') : '<p style="color: var(--text-tertiary); font-size: 0.85rem;">No suggestions yet</p>'}
          </div>
        </div>
        <div class="sidebar-section">
          <h3 class="sidebar-section-title">Trending</h3>
          <div class="trending-list">
            <div class="trending-item" onclick="App.searchPosts('space')">
              <div class="trending-title">#SpaceExploration</div>
              <div class="trending-count">2.4K posts</div>
            </div>
            <div class="trending-item" onclick="App.searchPosts('art')">
              <div class="trending-title">#DigitalArt</div>
              <div class="trending-count">1.8K posts</div>
            </div>
            <div class="trending-item" onclick="App.searchPosts('music')">
              <div class="trending-title">#MusicProduction</div>
              <div class="trending-count">1.2K posts</div>
            </div>
            <div class="trending-item" onclick="App.searchPosts('science')">
              <div class="trending-title">#ScienceFiction</div>
              <div class="trending-count">890 posts</div>
            </div>
          </div>
        </div>
      `;
    } catch (error) {
      console.error('Failed to update right sidebar:', error);
    }
  },

  // Render feed
  async renderFeed() {
    const mainContent = document.getElementById('main-content');

    try {
      const { posts } = await API.getPosts(this.currentUser ? 'feed' : 'all');

      mainContent.innerHTML = `
        <div class="compose-box hidden" id="compose-box"></div>
        ${this.currentUser ? `
          <div class="compose-box" id="compose-visible">
            <form id="compose-form">
              <div class="compose-header">
                <div class="sidebar-avatar" style="${Components.getAvatarStyle(this.currentUser.username)}">
                  ${Components.getInitials(this.currentUser.display_name)}
                </div>
                <textarea class="compose-textarea" id="compose-content" 
                         placeholder="What's happening in your universe?" maxlength="500"></textarea>
              </div>
              <div class="compose-footer">
                <span class="char-count" id="char-count">0/500</span>
                <button type="submit" class="btn btn-primary" id="compose-submit" disabled>Post</button>
              </div>
            </form>
          </div>
        ` : ''}
        <div class="post-feed" id="post-feed">
          ${posts.length ? posts.map(p => Components.postCard(p, this.currentUser?.id)).join('') : `
            <div class="empty-state">
              <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"></path>
              </svg>
              <h3 class="empty-state-title">No posts yet</h3>
              <p class="empty-state-text">
                ${this.currentUser ? 'Be the first to share something!' : 'Log in to see posts from people you follow.'}
              </p>
            </div>
          `}
        </div>
      `;

      // Re-bind compose form
      document.getElementById('compose-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleCreatePost();
      });

      const composeTextarea = document.getElementById('compose-content');
      composeTextarea?.addEventListener('input', (e) => {
        const charCount = document.getElementById('char-count');
        const submitBtn = document.getElementById('compose-submit');
        const count = e.target.value.length;

        charCount.textContent = `${count}/500`;
        charCount.className = 'char-count';
        if (count > 450) charCount.classList.add('warning');
        if (count >= 500) charCount.classList.add('danger');

        submitBtn.disabled = count === 0 || count > 500;
      });

    } catch (error) {
      console.error('Failed to load feed:', error);
      Components.showToast('Failed to load posts', 'error');
    }
  },

  // Render profile
  async renderProfile() {
    if (!this.viewedProfileId) return;

    const mainContent = document.getElementById('main-content');
    mainContent.innerHTML = '<div class="loading-spinner"></div>';

    try {
      const { user } = await API.getUser(this.viewedProfileId);
      const { posts } = await API.getPosts('user', this.viewedProfileId);

      const gradientColors = [
        ['#8b5cf6', '#06b6d4'],
        ['#f472b6', '#8b5cf6'],
        ['#06b6d4', '#10b981'],
        ['#f59e0b', '#ef4444']
      ];
      const colorIndex = user.id % gradientColors.length;
      const [c1, c2] = gradientColors[colorIndex];

      mainContent.innerHTML = `
        <div class="profile-header">
          <div class="profile-banner" style="background: linear-gradient(135deg, ${c1}, ${c2});"></div>
          <div class="profile-info">
            <div class="profile-avatar" style="${Components.getAvatarStyle(user.username)}">
              ${Components.getInitials(user.display_name)}
            </div>
            <div class="profile-actions">
              ${Components.followButton(user, user.is_following)}
            </div>
            <div class="profile-details">
              <h1 class="profile-name">${user.display_name}</h1>
              <p class="profile-username">@${user.username}</p>
              <p class="profile-bio">${user.bio || 'No bio yet'}</p>
              <div class="profile-stats">
                <div class="profile-stat" onclick="App.showUserFollowers(${user.id})">
                  <div class="profile-stat-value">${user.post_count}</div>
                  <div class="profile-stat-label">Posts</div>
                </div>
                <div class="profile-stat" onclick="App.showFollowers(${user.id})">
                  <div class="profile-stat-value">${user.follower_count}</div>
                  <div class="profile-stat-label">Followers</div>
                </div>
                <div class="profile-stat" onclick="App.showFollowing(${user.id})">
                  <div class="profile-stat-value">${user.following_count}</div>
                  <div class="profile-stat-label">Following</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div class="post-feed">
          ${posts.length ? posts.map(p => Components.postCard(p, this.currentUser?.id)).join('') : `
            <div class="empty-state">
              <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="3" y1="9" x2="21" y2="9"></line>
                <line x1="9" y1="21" x2="9" y2="9"></line>
              </svg>
              <h3 class="empty-state-title">No posts yet</h3>
              <p class="empty-state-text">
                ${user.is_own_profile ? 'Share your first post!' : `${user.display_name} hasn't posted anything yet.`}
              </p>
            </div>
          `}
        </div>
      `;

    } catch (error) {
      console.error('Failed to load profile:', error);
      mainContent.innerHTML = `
        <div class="empty-state">
          <h3 class="empty-state-title">User not found</h3>
          <p class="empty-state-text">This profile doesn't exist or has been removed.</p>
          <button class="btn btn-primary" onclick="App.navigateToFeed()">Go home</button>
        </div>
      `;
    }
  },

  // Render explore page
  async renderExplore() {
    const mainContent = document.getElementById('main-content');

    try {
      const { posts } = await API.getPosts('all');

      mainContent.innerHTML = `
        <h2 style="margin-bottom: var(--space-6); font-family: var(--font-heading);">Explore</h2>
        <div class="post-feed">
          ${posts.length ? posts.map(p => Components.postCard(p, this.currentUser?.id)).join('') : `
            <div class="empty-state">
              <h3 class="empty-state-title">No posts to explore</h3>
              <p class="empty-state-text">Be the first to post something!</p>
            </div>
          `}
        </div>
      `;

    } catch (error) {
      console.error('Failed to load explore:', error);
      Components.showToast('Failed to load posts', 'error');
    }
  },

  // Navigation
  navigateToFeed() {
    this.currentView = 'feed';
    this.viewedProfileId = null;
    this.renderView();
    window.scrollTo(0, 0);
  },

  navigateToExplore() {
    this.currentView = 'explore';
    this.viewedProfileId = null;
    this.renderView();
    window.scrollTo(0, 0);
  },

  async navigateToProfile(userId) {
    this.currentView = 'profile';
    this.viewedProfileId = userId;
    this.renderView();
    window.scrollTo(0, 0);
  },

  toggleUserDropdown() {
    document.querySelector('.user-dropdown')?.classList.toggle('active');
  },

  // Search
  handleSearch(query) {
    if (!query.trim()) {
      this.navigateToFeed();
      return;
    }
    this.searchPosts(query);
  },

  async searchPosts(query) {
    const mainContent = document.getElementById('main-content');
    mainContent.innerHTML = '<div class="loading-spinner"></div>';

    try {
      const { posts } = await API.getPosts('all', null, query);

      mainContent.innerHTML = `
        <h2 style="margin-bottom: var(--space-4); font-family: var(--font-heading);">Search results for "${query}"</h2>
        <div class="post-feed">
          ${posts.length ? posts.map(p => Components.postCard(p, this.currentUser?.id)).join('') : `
            <div class="empty-state">
              <h3 class="empty-state-title">No results found</h3>
              <p class="empty-state-text">Try a different search term.</p>
            </div>
          `}
        </div>
      `;

    } catch (error) {
      console.error('Search failed:', error);
      Components.showToast('Search failed', 'error');
    }
  },

  // Auth handlers
  showLoginModal() {
    document.getElementById('login-modal').classList.add('active');
    document.getElementById('login-email').focus();
  },

  showRegisterModal() {
    document.getElementById('register-modal').classList.add('active');
    document.getElementById('register-username').focus();
  },

  async handleLogin() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');

    try {
      const result = await API.login(email, password);
      this.currentUser = result.user;
      Components.closeModals();
      Components.showToast('Welcome back!');
      await this.renderView();
    } catch (error) {
      errorEl.textContent = error.message;
      errorEl.classList.add('visible');
    }
  },

  async handleRegister() {
    const username = document.getElementById('register-username').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const displayName = document.getElementById('register-name').value;
    const errorEl = document.getElementById('register-error');

    try {
      const result = await API.register(username, email, password, displayName);
      this.currentUser = result.user;
      Components.closeModals();
      Components.showToast('Welcome to NOVA!');
      await this.renderView();
    } catch (error) {
      errorEl.textContent = error.message;
      errorEl.classList.add('visible');
    }
  },

  async logout() {
    try {
      await API.logout();
      this.currentUser = null;
      Components.closeModals();
      Components.showToast('Logged out successfully');
      this.navigateToFeed();
    } catch (error) {
      Components.showToast('Logout failed', 'error');
    }
  },

  // Post handlers
  async handleCreatePost() {
    const content = document.getElementById('compose-content').value;
    if (!content.trim()) return;

    try {
      const { post } = await API.createPost(content);
      Components.showToast('Post published!');

      // Clear compose
      document.getElementById('compose-content').value = '';
      document.getElementById('char-count').textContent = '0/500';
      document.getElementById('compose-submit').disabled = true;

      // Add new post to top of feed
      const feed = document.getElementById('post-feed');
      const newPostCard = document.createElement('div');
      newPostCard.innerHTML = Components.postCard(post, this.currentUser.id);
      feed.insertBefore(newPostCard.firstElementChild, feed.firstChild);

    } catch (error) {
      Components.showToast(error.message, 'error');
    }
  },

  async deletePost(postId) {
    if (!confirm('Are you sure you want to delete this post?')) return;

    try {
      await API.deletePost(postId);
      const postCard = document.querySelector(`[data-post-id="${postId}"]`);
      if (postCard) {
        postCard.style.animation = 'fadeInUp 0.3s ease reverse';
        setTimeout(() => postCard.remove(), 300);
      }
      Components.showToast('Post deleted');
    } catch (error) {
      Components.showToast('Failed to delete post', 'error');
    }
  },

  async toggleLike(postId) {
    try {
      const { is_liked, like_count } = await API.likePost(postId);

      const postCard = document.querySelector(`[data-post-id="${postId}"]`);
      if (postCard) {
        const likeBtn = postCard.querySelector('.like-btn');
        const likeCount = postCard.querySelector('.like-count');
        const heartSvg = likeBtn.querySelector('svg');

        likeBtn.classList.toggle('liked', is_liked);
        heartSvg.setAttribute('fill', is_liked ? 'currentColor' : 'none');
        likeCount.textContent = like_count;
      }
    } catch (error) {
      Components.showToast('Failed to update like', 'error');
    }
  },

  async addComment(event, postId) {
    event.preventDefault();
    const input = document.getElementById(`comment-input-${postId}`);
    const content = input.value.trim();
    if (!content) return;

    try {
      const { comment } = await API.createComment(postId, content);

      // Add comment to list
      const commentsList = document.getElementById(`comments-list-${postId}`);
      const commentEl = document.createElement('div');
      commentEl.innerHTML = Components.commentItem(comment, this.currentUser.id);
      commentsList.appendChild(commentEl.firstElementChild);

      // Clear input
      input.value = '';

      // Update comment count
      const postCard = document.querySelector(`[data-post-id="${postId}"]`);
      const commentBtn = postCard.querySelector('.comment-btn span');
      commentBtn.textContent = parseInt(commentBtn.textContent) + 1;

    } catch (error) {
      Components.showToast('Failed to add comment', 'error');
    }
  },

  async deleteComment(commentId, postId) {
    try {
      await API.deleteComment(commentId);

      const commentEl = document.querySelector(`[data-comment-id="${commentId}"]`);
      if (commentEl) {
        commentEl.remove();
      }

      // Update comment count
      const postCard = document.querySelector(`[data-post-id="${postId}"]`);
      const commentBtn = postCard.querySelector('.comment-btn span');
      commentBtn.textContent = Math.max(0, parseInt(commentBtn.textContent) - 1);

    } catch (error) {
      Components.showToast('Failed to delete comment', 'error');
    }
  },

  // Follow handlers
  async toggleFollow(userId, event) {
    if (event) event.stopPropagation();
    if (!this.currentUser) {
      this.showLoginModal();
      return;
    }

    try {
      const { is_following, follower_count, following_count } = await API.followUser(userId);

      // Update follow button
      const btn = document.getElementById(`follow-btn-${userId}`);
      if (btn) {
        btn.className = `btn ${is_following ? 'btn-success' : 'btn-secondary'}`;
        btn.textContent = is_following ? 'Following' : 'Follow';
      }

      // Update sidebar stats if viewing own profile
      if (userId === this.currentUser.id && is_following !== undefined) {
        this.currentUser.following_count = following_count;
        this.updateSidebar();
      }

      // Update user cards in right sidebar
      const userCards = document.querySelectorAll('.user-suggestion-item');
      userCards.forEach(card => {
        const followBtn = card.querySelector('.btn');
        if (followBtn && followBtn.onclick.toString().includes(userId)) {
          followBtn.className = `btn ${is_following ? 'btn-success' : 'btn-secondary'}`;
          followBtn.textContent = is_following ? 'Following' : 'Follow';
        }
      });

      // If viewing profile, update stats
      if (this.viewedProfileId === userId) {
        const stats = document.querySelectorAll('.profile-stat-value');
        if (stats[1]) stats[1].textContent = follower_count;
      }

    } catch (error) {
      Components.showToast('Failed to update follow', 'error');
    }
  },

  // Show followers/following
  async showFollowers(userId) {
    const modal = document.getElementById('follow-modal');
    const title = document.getElementById('follow-modal-title');
    const list = document.getElementById('follow-modal-list');

    title.textContent = 'Followers';
    list.innerHTML = '<div class="loading-spinner"></div>';
    modal.classList.add('active');

    try {
      const { followers } = await API.getFollowers(userId);

      if (followers.length === 0) {
        list.innerHTML = '<p style="color: var(--text-tertiary); text-align: center; padding: var(--space-6);">No followers yet</p>';
      } else {
        list.innerHTML = followers.map(u => `
          <div class="follow-item">
            <div class="post-avatar">${Components.avatar(u, 'sm')}</div>
            <div class="follow-item-info">
              <div class="follow-item-name" onclick="Components.closeModals(); App.navigateToProfile(${u.id})">${u.display_name}</div>
              <div class="follow-item-username">@${u.username}</div>
              ${u.bio ? `<div class="follow-item-bio">${u.bio}</div>` : ''}
            </div>
          </div>
        `).join('');
      }
    } catch (error) {
      list.innerHTML = '<p style="color: var(--accent-danger); text-align: center;">Failed to load followers</p>';
    }
  },

  async showFollowing(userId) {
    const modal = document.getElementById('follow-modal');
    const title = document.getElementById('follow-modal-title');
    const list = document.getElementById('follow-modal-list');

    title.textContent = 'Following';
    list.innerHTML = '<div class="loading-spinner"></div>';
    modal.classList.add('active');

    try {
      const { following } = await API.getFollowing(userId);

      if (following.length === 0) {
        list.innerHTML = '<p style="color: var(--text-tertiary); text-align: center; padding: var(--space-6);">Not following anyone yet</p>';
      } else {
        list.innerHTML = following.map(u => `
          <div class="follow-item">
            <div class="post-avatar">${Components.avatar(u, 'sm')}</div>
            <div class="follow-item-info">
              <div class="follow-item-name" onclick="Components.closeModals(); App.navigateToProfile(${u.id})">${u.display_name}</div>
              <div class="follow-item-username">@${u.username}</div>
              ${u.bio ? `<div class="follow-item-bio">${u.bio}</div>` : ''}
            </div>
          </div>
        `).join('');
      }
    } catch (error) {
      list.innerHTML = '<p style="color: var(--accent-danger); text-align: center;">Failed to load following</p>';
    }
  },

  // Edit profile
  async handleEditProfile() {
    const displayName = document.getElementById('edit-display-name').value;
    const bio = document.getElementById('edit-bio').value;

    try {
      const { user } = await API.updateUser(this.currentUser.id, { displayName, bio });
      this.currentUser = { ...this.currentUser, ...user };

      Components.closeModals();
      Components.showToast('Profile updated!');

      // Re-render
      this.updateNavbar();
      this.updateSidebar();

      if (this.viewedProfileId === this.currentUser.id) {
        this.renderProfile();
      }
    } catch (error) {
      Components.showToast('Failed to update profile', 'error');
    }
  }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => App.init());