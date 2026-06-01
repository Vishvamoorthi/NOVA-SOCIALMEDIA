// NOVA API Client

const API = {
  baseUrl: '/api',

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Request failed');
      }

      return data;
    } catch (error) {
      throw error;
    }
  },

  // Auth
  async register(username, email, password, displayName) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password, displayName })
    });
  },

  async login(email, password) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  },

  async logout() {
    return this.request('/auth/logout', { method: 'POST' });
  },

  async getCurrentUser() {
    return this.request('/auth/me');
  },

  // Users
  async getUsers(search = '') {
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    return this.request(`/users${query}`);
  },

  async getUser(userId) {
    return this.request(`/users/${userId}`);
  },

  async updateUser(userId, data) {
    return this.request(`/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  async followUser(userId) {
    return this.request(`/users/${userId}/follow`, { method: 'POST' });
  },

  async getFollowers(userId) {
    return this.request(`/users/${userId}/followers`);
  },

  async getFollowing(userId) {
    return this.request(`/users/${userId}/following`);
  },

  // Posts
  async getPosts(type = 'all', userId = null, search = '') {
    let query = '';
    const params = [];

    if (type === 'feed') params.push('type=feed');
    if (userId) params.push(`userId=${userId}`);
    if (search) params.push(`search=${encodeURIComponent(search)}`);

    if (params.length) query = '?' + params.join('&');

    return this.request(`/posts${query}`);
  },

  async createPost(content, imageUrl = '') {
    return this.request('/posts', {
      method: 'POST',
      body: JSON.stringify({ content, imageUrl })
    });
  },

  async deletePost(postId) {
    return this.request(`/posts/${postId}`, { method: 'DELETE' });
  },

  async likePost(postId) {
    return this.request(`/posts/${postId}/like`, { method: 'POST' });
  },

  async getPostLikes(postId) {
    return this.request(`/posts/${postId}/likes`);
  },

  // Comments
  async getComments(postId) {
    return this.request(`/posts/${postId}/comments`);
  },

  async createComment(postId, content) {
    return this.request(`/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content })
    });
  },

  async deleteComment(commentId) {
    return this.request(`/comments/${commentId}`, { method: 'DELETE' });
  }
};

// Make API available globally
window.API = API;