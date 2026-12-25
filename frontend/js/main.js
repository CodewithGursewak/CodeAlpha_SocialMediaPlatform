/**
 * Connectify â€” Core Application State, Fetch API Layer & Shared UI Shell
 * Prepared for Node.js + Express.js + MongoDB Atlas + Mongoose backend.
 */

const IS_LOCAL =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1";

const API_CONFIG = {
  BASE_URL: IS_LOCAL
    ? "http://localhost:5001/api"
    : `${window.location.origin}/api`,
  SERVER_URL: IS_LOCAL
    ? "http://localhost:5001"
    : window.location.origin,
  USE_BACKEND: true,
};

function resolveMediaUrl(url) {
  if (!url) return "images/default-profile.png";
  if (url.startsWith("http") || url.startsWith("data:") || url.startsWith("images/")) {
    return url;
  }
  if (url.startsWith("/uploads/")) {
    if (url === "/uploads/default-profile.png") return "images/default-profile.png";
    return `${API_CONFIG.SERVER_URL}${url}`;
  }
  return url;
}

const STORAGE_KEY = "connectify_app_state_v1";

/**
 * Reusable Fetch API wrapper with JWT Bearer token support.
 * @param {string} endpoint - API path e.g. "/posts"
 * @param {RequestInit} options - Fetch options
 */
async function apiRequest(endpoint, options = {}) {
  if (!API_CONFIG.USE_BACKEND) {
    return null;
  }

  const token = localStorage.getItem("connectify_token");
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }
  return data;
}

const ICONS = {
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V9.5z"/></svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>`,
  explore: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`,
  reels: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="18" rx="3"/><path d="M2 8h20"/><path d="m10 12 5 3-5 3v-6z"/></svg>`,
  messages: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
  notifications: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
  create: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
  heartFilled: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
  comment: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
  share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
  bookmark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
  bookmarkFilled: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="m19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  more: `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>`,
};

function createInitialState() {
  if (API_CONFIG.USE_BACKEND) {
    return {
      currentUserId: null,
      users: [],
      stories: [],
      posts: [],
      notifications: [],
      conversations: [],
    };
  }
  return {
    currentUserId: "u_me",
    users: [
      {
        id: "u_me",
        username: "alex.morgan",
        fullName: "Alex Morgan",
        email: "alex@connectify.app",
        password: "password123",
        avatar: "images/posts/avatar-1.jpg",
        bio: "Visual storyteller & coffee minimalist.\nCapturing light, architecture & quiet mornings.",
        website: "https://alexmorgan.studio",
        followers: ["u_2", "u_3", "u_4"],
        following: ["u_2", "u_3"],
        isPrivate: false,
        showActivity: true,
        emailNotifications: true,
      },
      {
        id: "u_2",
        username: "daniel.k",
        fullName: "Daniel Kim",
        email: "daniel@connectify.app",
        password: "password123",
        avatar: "images/posts/avatar-2.jpg",
        bio: "Alpine trails, 35mm film & golden hour chaser.",
        website: "https://danielkim.photo",
        followers: ["u_me", "u_3"],
        following: ["u_me", "u_4"],
        isPrivate: false,
      },
      {
        id: "u_3",
        username: "sofia.lin",
        fullName: "Sofia Lin",
        email: "sofia@connectify.app",
        password: "password123",
        avatar: "images/posts/avatar-3.jpg",
        bio: "Product designer. Obsessed with typography & clean spaces.",
        website: "https://sofialin.design",
        followers: ["u_me", "u_2", "u_4"],
        following: ["u_me"],
        isPrivate: false,
      },
      {
        id: "u_4",
        username: "noah.rivera",
        fullName: "Noah Rivera",
        email: "noah@connectify.app",
        password: "password123",
        avatar: "images/posts/avatar-4.jpg",
        bio: "Coastal architecture & digital art experiments.",
        website: "",
        followers: ["u_2"],
        following: ["u_me", "u_3"],
        isPrivate: false,
      },
      {
        id: "u_5",
        username: "maya.chen",
        fullName: "Maya Chen",
        email: "maya@connectify.app",
        password: "password123",
        avatar: "images/default-profile.png",
        bio: "Matcha, ceramics & weekend road trips.",
        website: "",
        followers: ["u_3"],
        following: [],
        isPrivate: false,
      },
    ],
    stories: [
      { id: "s_1", userId: "u_me", image: "images/posts/post-1.jpg", caption: "Morning espresso ritual", viewed: false },
      { id: "s_2", userId: "u_2", image: "images/posts/post-2.jpg", caption: "Summit ridge at 6:15 AM", viewed: false },
      { id: "s_3", userId: "u_3", image: "images/posts/post-3.jpg", caption: "Nightfall in the studio", viewed: false },
      { id: "s_4", userId: "u_4", image: "images/posts/post-4.jpg", caption: "Color palette studies", viewed: true },
      { id: "s_5", userId: "u_5", image: "images/posts/post-5.jpg", caption: "Forest walk", viewed: false },
    ],
    posts: [
      {
        id: "p_1",
        userId: "u_3",
        image: "images/posts/post-1.jpg",
        caption: "Slow morning light, oat latte, and a fresh notebook to sketch out the week.",
        location: "Copenhagen, Denmark",
        category: "lifestyle",
        createdAt: "2h",
        likes: ["u_me", "u_2", "u_4"],
        bookmarks: ["u_me"],
        comments: [
          { id: "c_1", userId: "u_2", text: "The morning shadows in this shot are unreal.", createdAt: "1h" },
          { id: "c_2", userId: "u_me", text: "Need this exact cafe setup right now.", createdAt: "42m" },
        ],
      },
      {
        id: "p_2",
        userId: "u_2",
        image: "images/posts/post-2.jpg",
        caption: "Made it to the ridge just as the mist cleared. Worth every step of the 4 AM hike.",
        location: "Dolomites, Italy",
        category: "travel",
        createdAt: "5h",
        likes: ["u_me", "u_3", "u_4", "u_5"],
        bookmarks: [],
        comments: [
          { id: "c_3", userId: "u_4", text: "Golden hour perfection!", createdAt: "3h" },
        ],
      },
      {
        id: "p_3",
        userId: "u_4",
        image: "images/posts/post-3.jpg",
        caption: "Exploring deep cobalt gradients and minimal geometric forms for our next exhibition.",
        location: "Brooklyn, NY",
        category: "design",
        createdAt: "9h",
        likes: ["u_3", "u_5"],
        bookmarks: [],
        comments: [
          { id: "c_4", userId: "u_3", text: "Love the depth in these tones.", createdAt: "6h" },
        ],
      },
      {
        id: "p_4",
        userId: "u_me",
        image: "images/posts/post-4.jpg",
        caption: "Soft pastel light study from the weekend studio session.",
        location: "San Francisco, CA",
        category: "design",
        createdAt: "1d",
        likes: ["u_2", "u_3"],
        bookmarks: [],
        comments: [],
      },
      {
        id: "p_5",
        userId: "u_me",
        image: "images/posts/post-5.jpg",
        caption: "Emerald canopy after the rain. Nothing beats fresh pine air.",
        location: "Olympic National Park",
        category: "nature",
        createdAt: "2d",
        likes: ["u_2", "u_4", "u_5"],
        bookmarks: [],
        comments: [
          { id: "c_5", userId: "u_2", text: "Favorite park on the west coast.", createdAt: "1d" },
        ],
      },
      {
        id: "p_6",
        userId: "u_5",
        image: "images/posts/post-6.jpg",
        caption: "Warm amber sunset tones to wrap up the month.",
        location: "Kyoto, Japan",
        category: "travel",
        createdAt: "3d",
        likes: ["u_me", "u_3"],
        bookmarks: [],
        comments: [],
      },
    ],
    notifications: [
      {
        id: "n_1",
        type: "like",
        actorId: "u_2",
        postId: "p_5",
        text: "liked your photo.",
        time: "14m",
        unread: true,
      },
      {
        id: "n_2",
        type: "comment",
        actorId: "u_3",
        postId: "p_4",
        text: 'commented: "Such a clean composition!"',
        time: "1h",
        unread: true,
      },
      {
        id: "n_3",
        type: "follow",
        actorId: "u_4",
        text: "started following you.",
        time: "3h",
        unread: true,
      },
      {
        id: "n_4",
        type: "follow",
        actorId: "u_5",
        text: "started following you.",
        time: "1d",
        unread: false,
      },
    ],
    conversations: [
      {
        id: "conv_1",
        userId: "u_3",
        online: true,
        unread: true,
        messages: [
          { id: "m_1", senderId: "u_3", text: "Hey Alex! Loved your latest studio post.", time: "10:15 AM" },
          { id: "m_2", senderId: "u_me", text: "Thanks Sofia! Are you free for coffee later?", time: "10:18 AM" },
          { id: "m_3", senderId: "u_3", text: "Yes! Let's meet at 3 PM near the park.", time: "10:20 AM" },
        ],
      },
      {
        id: "conv_2",
        userId: "u_2",
        online: true,
        unread: false,
        messages: [
          { id: "m_4", senderId: "u_2", text: "Sending you the raw mountain shots tonight.", time: "Yesterday" },
          { id: "m_5", senderId: "u_me", text: "Awesome, can't wait to see them!", time: "Yesterday" },
        ],
      },
      {
        id: "conv_3",
        userId: "u_4",
        online: false,
        unread: false,
        messages: [
          { id: "m_6", senderId: "u_4", text: "What lens did you use in Olympic Park?", time: "2d" },
        ],
      },
    ],
  };
}

const ConnectifyStore = {
  getState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (err) {
      console.warn("Failed to parse local state, resetting.", err);
    }
    const fresh = createInitialState();
    this.saveState(fresh);
    return fresh;
  },

  saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  },

  getCurrentUser() {
    const state = this.getState();
    return state.users.find((u) => u.id === state.currentUserId) || null;
  },

  getUserById(id) {
    const state = this.getState();
    return state.users.find((u) => u.id === id) || null;
  },

  getUserByUsername(username) {
    const state = this.getState();
    return (
      state.users.find(
        (u) => u.username.toLowerCase() === String(username).toLowerCase()
      ) || null
    );
  },
};

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(message, type = "info") {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container";
    document.body.appendChild(container);
  }
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(8px)";
    toast.style.transition = "all 200ms ease";
    setTimeout(() => toast.remove(), 220);
  }, 2800);
}

/**
 * Renders the shared navigation shell (Sidebar, Mobile Header, Mobile Bottom Nav,
 * Search Drawer, and reusable Modals) for authenticated app pages.
 */
function renderAppShell(activePage) {
  const shellTarget = document.getElementById("app-shell");
  if (!shellTarget) return;

  const state = ConnectifyStore.getState();
  const me = ConnectifyStore.getCurrentUser();
  if (!me) {
    window.location.replace("login.html");
    return;
  }
  const unreadNotifs = state.notifications.filter((n) => n.unread).length;
  const unreadMsgs = state.conversations.filter((c) => c.unread).length;

  const navHtml = `
    <aside class="sidebar" aria-label="Primary Navigation">
      <div>
        <a href="home.html" class="sidebar-brand">
          <img src="images/logo.png" alt="Connectify logo" />
          <span class="sidebar-brand-name">Connectify</span>
        </a>
        <nav class="sidebar-nav">
          <a href="home.html" class="nav-item ${activePage === "home" ? "active" : ""}">
            ${ICONS.home}
            <span class="nav-label">Home</span>
          </a>
          <button type="button" class="nav-item" id="nav-search-btn">
            ${ICONS.search}
            <span class="nav-label">Search</span>
          </button>
          <a href="explore.html" class="nav-item ${activePage === "explore" ? "active" : ""}">
            ${ICONS.explore}
            <span class="nav-label">Explore</span>
          </a>
          <a href="explore.html?tab=reels" class="nav-item ${activePage === "reels" ? "active" : ""}">
            ${ICONS.reels}
            <span class="nav-label">Reels</span>
          </a>
          <a href="messages.html" class="nav-item ${activePage === "messages" ? "active" : ""}">
            ${ICONS.messages}
            ${unreadMsgs > 0 ? `<span class="nav-badge" id="msg-badge">${unreadMsgs}</span>` : ""}
            <span class="nav-label">Messages</span>
          </a>
          <a href="notifications.html" class="nav-item ${activePage === "notifications" ? "active" : ""}">
            ${ICONS.notifications}
            ${unreadNotifs > 0 ? `<span class="nav-badge" id="notif-badge">${unreadNotifs}</span>` : ""}
            <span class="nav-label">Notifications</span>
          </a>
          <button type="button" class="nav-item ${activePage === "create" ? "active" : ""}" id="nav-create-btn">
            ${ICONS.create}
            <span class="nav-label">Create</span>
          </button>
          <a href="profile.html" class="nav-item ${activePage === "profile" ? "active" : ""}">
            <img src="${escapeHtml(me.avatar)}" alt="${escapeHtml(me.username)}" class="nav-item-avatar" />
            <span class="nav-label">Profile</span>
          </a>
        </nav>
      </div>
      <div class="sidebar-footer">
        <a href="settings.html" class="nav-item ${activePage === "settings" ? "active" : ""}">
          ${ICONS.settings}
          <span class="nav-label">Settings</span>
        </a>
      </div>
    </aside>

    <header class="mobile-header">
      <a href="home.html" class="mobile-header-brand">
        <img src="images/logo.png" alt="Connectify" />
        <span class="gradient-text">Connectify</span>
      </a>
      <div class="mobile-header-actions">
        <button type="button" class="icon-btn" id="mobile-search-btn" aria-label="Search">${ICONS.search}</button>
        <a href="notifications.html" class="icon-btn" aria-label="Notifications">${ICONS.notifications}</a>
        <a href="messages.html" class="icon-btn" aria-label="Messages">${ICONS.messages}</a>
      </div>
    </header>

    <nav class="mobile-bottom-nav" aria-label="Mobile Navigation">
      <a href="home.html" class="nav-item ${activePage === "home" ? "active" : ""}" aria-label="Home">${ICONS.home}</a>
      <a href="explore.html" class="nav-item ${activePage === "explore" ? "active" : ""}" aria-label="Explore">${ICONS.explore}</a>
      <a href="create_post.html" class="nav-item ${activePage === "create" ? "active" : ""}" aria-label="Create">${ICONS.create}</a>
      <a href="settings.html" class="nav-item ${activePage === "settings" ? "active" : ""}" aria-label="Settings">${ICONS.settings}</a>
      <a href="profile.html" class="nav-item ${activePage === "profile" ? "active" : ""}" aria-label="Profile">
        <img src="${escapeHtml(me.avatar)}" alt="${escapeHtml(me.username)}" class="nav-item-avatar" />
      </a>
    </nav>

    <aside class="search-drawer" id="search-drawer" aria-label="Search Users">
      <div class="search-drawer-header">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
          <h2 class="search-drawer-title" style="margin:0;">Search</h2>
          <button type="button" class="icon-btn" id="close-search-drawer" aria-label="Close search">${ICONS.close}</button>
        </div>
        <div class="search-input-box">
          ${ICONS.search}
          <input type="search" id="drawer-search-input" placeholder="Search users by name or @username..." autocomplete="off" />
        </div>
      </div>
      <div class="search-results" id="drawer-search-results"></div>
    </aside>

    <div class="modal-backdrop" id="post-detail-modal" aria-hidden="true">
      <div class="modal modal-lg" role="dialog" aria-modal="true" id="post-detail-dialog"></div>
    </div>

    <div class="modal-backdrop" id="quick-create-modal" aria-hidden="true">
      <div class="modal" role="dialog" aria-modal="true" style="max-width:560px;">
        <div class="modal-header">
          <h2 class="modal-title">Create new post</h2>
          <button type="button" class="icon-btn" data-close-modal="quick-create-modal" aria-label="Close">${ICONS.close}</button>
        </div>
        <div class="modal-body" id="quick-create-body"></div>
      </div>
    </div>

    <div class="modal-backdrop" id="story-modal" aria-hidden="true">
      <div class="modal" role="dialog" aria-modal="true" style="max-width:420px;background:#000;color:#fff;">
        <div id="story-modal-content"></div>
      </div>
    </div>
  `;

  shellTarget.innerHTML = navHtml;

  // Bind Create button -> opens modal or navigates to create_post.html
  const createBtn = document.getElementById("nav-create-btn");
  if (createBtn) {
    createBtn.addEventListener("click", () => {
      if (typeof openCreatePostModal === "function") {
        openCreatePostModal();
      } else {
        window.location.href = "create_post.html";
      }
    });
  }

  // Generic modal backdrop close
  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) {
        backdrop.classList.remove("open");
        backdrop.setAttribute("aria-hidden", "true");
      }
    });
  });

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-close-modal");
      closeModal(id);
    });
  });

  if (typeof initSearchDrawer === "function") {
    initSearchDrawer();
  }
}

function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add("open");
  el.setAttribute("aria-hidden", "false");
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove("open");
  el.setAttribute("aria-hidden", "true");
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document.querySelectorAll(".modal-backdrop.open").forEach((m) => {
      m.classList.remove("open");
      m.setAttribute("aria-hidden", "true");
    });
    const drawer = document.getElementById("search-drawer");
    if (drawer) drawer.classList.remove("open");
  }
});

function upsertBackendUser(rawUser, setCurrent = false) {
  if (!rawUser) return null;
  const state = ConnectifyStore.getState();
  const id = rawUser.id || rawUser._id;
  const idx = state.users.findIndex(
    (u) => u.id === id || (rawUser.username && u.username === rawUser.username)
  );
  const existing = idx >= 0 ? state.users[idx] : null;
  const normalized = {
    id,
    username: rawUser.username,
    fullName: rawUser.fullName,
    email: rawUser.email || "",
    avatar: resolveMediaUrl(rawUser.avatar),
    bio: rawUser.bio || "",
    website: rawUser.website || "",
    followers: Array.isArray(rawUser.followers)
      ? rawUser.followers.map(String)
      : existing
      ? existing.followers || []
      : [],
    following: Array.isArray(rawUser.following)
      ? rawUser.following.map(String)
      : existing
      ? existing.following || []
      : [],
    isPrivate: Boolean(rawUser.isPrivate),
    showActivity: rawUser.showActivity !== false,
    emailNotifications: rawUser.emailNotifications !== false,
  };

  if (idx >= 0) {
    state.users[idx] = { ...state.users[idx], ...normalized };
  } else {
    state.users.push(normalized);
  }
  if (setCurrent) state.currentUserId = id;
  ConnectifyStore.saveState(state);
  return normalized;
}

async function syncBackendData() {
  if (!API_CONFIG.USE_BACKEND) return;
  const token = localStorage.getItem("connectify_token");
  if (!token) {
    window.location.href = "login.html";
    return;
  }

  try {
    const [meRes, postsRes, usersRes, notifsRes] = await Promise.all([
      apiRequest("/auth/me"),
      apiRequest("/posts").catch(() => null),
      apiRequest("/users/search?q=").catch(() => null),
      apiRequest("/notifications").catch(() => null),
    ]);

    if (meRes && meRes.user) {
      upsertBackendUser(meRes.user, true);
    }

    const state = ConnectifyStore.getState();

    if (usersRes && Array.isArray(usersRes.users)) {
      usersRes.users.forEach((u) => upsertBackendUser(u, false));
    }

    if (postsRes && Array.isArray(postsRes.posts)) {
      state.posts = postsRes.posts.map((p) => {
        if (p.user && typeof p.user === "object") {
          upsertBackendUser(p.user, false);
        }
        return {
          id: p._id || p.id,
          userId: (p.user && (p.user._id || p.user.id)) || p.user,
          image: resolveMediaUrl(p.image),
          caption: p.caption || "",
          location: p.location || "",
          category: p.category || "lifestyle",
          createdAt: p.createdAt ? new Date(p.createdAt).toLocaleDateString() : "Just now",
          likes: (p.likes || []).map((id) => String(id)),
          bookmarks: (p.bookmarks || []).map((id) => String(id)),
          comments: (p.comments || []).map((c) => {
            if (c.user && typeof c.user === "object") upsertBackendUser(c.user, false);
            return {
              id: c._id || c.id,
              userId: (c.user && (c.user._id || c.user.id)) || c.user,
              text: c.text,
              createdAt: c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "Just now",
            };
          }),
        };
      });
    }

    if (notifsRes && Array.isArray(notifsRes.notifications)) {
      state.notifications = notifsRes.notifications.map((n) => {
        if (n.actor && typeof n.actor === "object") upsertBackendUser(n.actor, false);
        return {
          id: n._id || n.id,
          type: n.type,
          actorId: (n.actor && (n.actor._id || n.actor.id)) || n.actor,
          postId: (n.post && (n.post._id || n.post.id)) || n.post,
          text: n.text,
          time: n.createdAt ? new Date(n.createdAt).toLocaleDateString() : "Just now",
          unread: Boolean(n.unread),
        };
      });
    }

    ConnectifyStore.saveState(ConnectifyStore.getState());
    const latest = ConnectifyStore.getState();
    latest.posts = state.posts;
    latest.notifications = state.notifications;
    ConnectifyStore.saveState(latest);
  } catch (err) {
    console.warn("Backend sync error:", err.message);
    if (String(err.message).toLowerCase().includes("authorized")) {
      localStorage.removeItem("connectify_token");
      window.location.href = "login.html";
    }
  }
}
