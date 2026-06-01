// NOVA UI Components

const Components = {
  // Generate avatar gradient based on username
  getAvatarStyle(username) {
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
    const hash = (username || 'u').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const [c1, c2] = colors[hash % colors.length];
    return `background: linear-gradient(135deg, ${c1}, ${c2})`;
  },

  // Get initials from name
  getInitials(name) {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  },

  // Format relative time
  formatTime(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = (now - date) / 1000;

    if (diff < 60) return 'now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
    if (diff < 2592000) return `${Math.floor(diff / 604800)}w`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  },

  // Render user avatar
  avatar(user, size = 'md') {
    const sizeClasses = {
      sm: 'width: 32px; height: 32px; font-size: 0.75rem;',
      md: 'width: 48px; height: 48px; font-size: 1rem;',
      lg: 'width: 64px; height: 64px; font-size: 1.25rem;',
      xl: 'width: 80px; height: 80px; font-size: 1.5rem;',
      xxl: 'width: 120px; height: 120px; font-size: 2.5rem;'
    };

    if (user.avatar_url) {
      return `<img src="${user.avatar_url}" alt="${user.display_name}" 
              style="${sizeClasses[size] || sizeClasses.md} 
              border-radius: 9999px; object-fit: cover;">`;
    }

    return `<div style="${this.getAvatarStyle(user.username)} 
                ${sizeClasses[size] || sizeClasses.md} 
                border-radius: 9999px; display: flex; 
                align-items: center; justify-content: center; 
                font-family: 'Space Grotesk', sans-serif; 
                font-weight: 600; color: white; 
                cursor: pointer;"
                onclick="App.navigateToProfile(${user.id})">
              ${this.getInitials(user.display_name)}
            </div>`;
  },

  // Render post card
  postCard(post, currentUserId) {
    const isOwnPost = currentUserId && post.user_id === currentUserId;

    return `
      <article class="post-card" data-post-id="${post.id}">
        <header class="post-header">
          <div class="post-avatar" onclick="App.navigateToProfile(${post.user_id})">
            ${this.avatar({ username: post.username, display_name: post.display_name, avatar_url: post.avatar_url }, 'md')}
          </div>
          <div class="post-author-info">
            <span class="post-author-name" onclick="App.navigateToProfile(${post.user_id})">
              ${post.display_name}
            </span>
            <span class="post-author-username">@${post.username}</span>
            <span class="post-timestamp">${this.formatTime(post.created_at)}</span>
          </div>
          ${isOwnPost ? `
            <div style="position: relative;">
              <button class="post-menu-btn" onclick="Components.togglePostMenu(this, ${post.id})">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="1"></circle>
                  <circle cx="12" cy="5" r="1"></circle>
                  <circle cx="12" cy="19" r="1"></circle>
                </svg>
              </button>
              <div class="post-menu-dropdown" id="menu-${post.id}">
                <div class="post-menu-item danger" onclick="App.deletePost(${post.id})">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"></path>
                  </svg>
                  Delete post
                </div>
              </div>
            </div>
          ` : ''}
        </header>
        
        <div class="post-content">${this.escapeHtml(post.content)}</div>
        
        ${post.image_url ? `<img src="${post.image_url}" alt="Post image" class="post-image" loading="lazy">` : ''}
        
        <div class="post-actions">
          <button class="post-action-btn like-btn ${post.is_liked ? 'liked' : ''}" 
                  onclick="App.toggleLike(${post.id})">
            <svg viewBox="0 0 24 24" fill="${post.is_liked ? 'currentColor' : 'none'}" 
                 stroke="currentColor" stroke-width="2">
              <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"></path>
            </svg>
            <span class="like-count">${post.like_count || 0}</span>
          </button>
          <button class="post-action-btn comment-btn" onclick="Components.toggleComments(${post.id})">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"></path>
            </svg>
            <span>${post.comment_count || 0}</span>
          </button>
        </div>
        
        <div class="post-comments hidden" id="comments-${post.id}">
          <div class="comments-list" id="comments-list-${post.id}"></div>
          ${currentUserId ? `
            <form class="comment-form" onsubmit="App.addComment(event, ${post.id})">
              <input type="text" class="comment-input" placeholder="Write a comment..." 
                     maxlength="200" name="content" id="comment-input-${post.id}">
              <button type="submit" class="btn btn-primary btn-sm">Post</button>
            </form>
          ` : ''}
        </div>
      </article>
    `;
  },

  // Render comment item
  commentItem(comment, currentUserId) {
    return `
      <div class="comment-item" data-comment-id="${comment.id}">
        <div class="comment-avatar">
          ${this.avatar({ username: comment.username, display_name: comment.display_name, avatar_url: comment.avatar_url }, 'sm')}
        </div>
        <div class="comment-content-wrapper">
          <span class="comment-author">${comment.display_name}</span>
          <span class="comment-timestamp">${this.formatTime(comment.created_at)}</span>
          <div class="comment-text">${this.escapeHtml(comment.content)}</div>
        </div>
        ${comment.is_own ? `
          <button class="comment-delete-btn" onclick="App.deleteComment(${comment.id}, ${comment.post_id})">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
              <path d="M18 6L6 18M6 6l12 12"></path>
            </svg>
          </button>
        ` : ''}
      </div>
    `;
  },

  // Render user card (for suggestions)
  userCard(user) {
    return `
      <div class="user-suggestion-item">
        <div class="post-avatar">
          ${this.avatar(user, 'sm')}
        </div>
        <div class="user-suggestion-info">
          <div class="user-suggestion-name" onclick="App.navigateToProfile(${user.id})">${user.display_name}</div>
          <div class="user-suggestion-username">@${user.username}</div>
        </div>
        ${user.is_following !== undefined ? `
          <button class="btn ${user.is_following ? 'btn-success' : 'btn-secondary'} btn-sm" 
                  onclick="App.toggleFollow(${user.id}, event)">
            ${user.is_following ? 'Following' : 'Follow'}
          </button>
        ` : ''}
      </div>
    `;
  },

  // Render follow button
  followButton(user, isFollowing) {
    if (user.is_own_profile) {
      return `<button class="btn btn-secondary" onclick="Components.openEditProfile()">Edit profile</button>`;
    }
    return `
      <button class="btn ${isFollowing ? 'btn-success' : 'btn-secondary'}" 
              onclick="App.toggleFollow(${user.id})"
              id="follow-btn-${user.id}">
        ${isFollowing ? 'Following' : 'Follow'}
      </button>
    `;
  },

  // Escape HTML
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  // Toggle post menu
  togglePostMenu(btn, postId) {
    // Close all other menus
    document.querySelectorAll('.post-menu-dropdown.active').forEach(menu => {
      if (menu.id !== `menu-${postId}`) {
        menu.classList.remove('active');
      }
    });

    const menu = document.getElementById(`menu-${postId}`);
    if (menu) {
      menu.classList.toggle('active');
    }
  },

  // Toggle comments section
  async toggleComments(postId) {
    const container = document.getElementById(`comments-${postId}`);
    const listContainer = document.getElementById(`comments-list-${postId}`);

    if (container.classList.contains('hidden')) {
      // Load comments
      try {
        const { comments } = await API.getComments(postId);
        listContainer.innerHTML = comments.map(c => this.commentItem(c, App.currentUser?.id)).join('');
      } catch (error) {
        console.error('Failed to load comments:', error);
      }
      container.classList.remove('hidden');
      // Force visibility after class removal
      container.style.display = 'block';
    } else {
      container.classList.add('hidden');
      container.style.display = 'none';
    }
  },

  // Open edit profile modal
  openEditProfile() {
    if (!App.currentUser) return;
    
    const modal = document.getElementById('edit-profile-modal');
    const nameInput = document.getElementById('edit-display-name');
    const bioInput = document.getElementById('edit-bio');

    nameInput.value = App.currentUser.display_name || '';
    bioInput.value = App.currentUser.bio || '';

    modal.classList.add('active');
  },

  // Close all modals
  closeModals() {
    document.querySelectorAll('.modal-overlay').forEach(modal => {
      modal.classList.remove('active');
    });
    document.querySelectorAll('.post-menu-dropdown.active').forEach(menu => {
      menu.classList.remove('active');
    });
  },

  // Show toast notification
  showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        ${type === 'success' 
          ? '<path d="M22 11.08V12a10 10 0 11-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>'
          : '<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line>'
        }
      </svg>
      <span class="toast-message">${message}</span>
      <button class="toast-close" onclick="this.parentElement.remove()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
          <path d="M18 6L6 18M6 6l12 12"></path>
        </svg>
      </button>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'slideIn 0.3s ease reverse';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }
};

// Make Components available globally
window.Components = Components;