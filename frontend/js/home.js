/**
 * Connectify â€” Home Feed, Stories & Suggested Users
 */

function renderStories() {
  const list = document.getElementById("stories-list");
  if (!list) return;

  const state = ConnectifyStore.getState();
  list.innerHTML = state.stories
    .map((story) => {
      const user = ConnectifyStore.getUserById(story.userId);
      if (!user) return "";
      return `
        <button type="button" class="story-item" data-story-id="${story.id}">
          <span class="story-ring ${story.viewed ? "viewed" : ""}">
            <img src="${escapeHtml(user.avatar)}" alt="${escapeHtml(user.username)}" />
          </span>
          <span class="story-username">${escapeHtml(user.username)}</span>
        </button>
      `;
    })
    .join("");

  list.querySelectorAll("[data-story-id]").forEach((btn) => {
    btn.addEventListener("click", () => openStoryModal(btn.getAttribute("data-story-id")));
  });
}

function openStoryModal(storyId) {
  const state = ConnectifyStore.getState();
  const story = state.stories.find((s) => s.id === storyId);
  if (!story) return;

  story.viewed = true;
  ConnectifyStore.saveState(state);
  renderStories();

  const user = ConnectifyStore.getUserById(story.userId);
  const content = document.getElementById("story-modal-content");
  if (!content) return;

  content.innerHTML = `
    <div style="position:relative;">
      <div style="position:absolute;top:0;left:0;right:0;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;background:linear-gradient(to bottom, rgba(0,0,0,0.65), transparent);z-index:2;">
        <div style="display:flex;align-items:center;gap:10px;">
          <img src="${escapeHtml(user.avatar)}" alt="${escapeHtml(user.username)}" class="avatar avatar-sm" />
          <span class="font-semibold text-sm">${escapeHtml(user.username)}</span>
        </div>
        <button type="button" class="icon-btn" id="close-story-btn" style="color:#fff;" aria-label="Close story">${ICONS.close}</button>
      </div>
      <img src="${escapeHtml(story.image)}" alt="Story" style="width:100%;max-height:78vh;object-fit:cover;display:block;" />
      <div style="padding:14px 16px;background:rgba(0,0,0,0.8);font-size:0.875rem;">
        ${escapeHtml(story.caption)}
      </div>
    </div>
  `;

  openModal("story-modal");
  document.getElementById("close-story-btn").addEventListener("click", () => closeModal("story-modal"));
}

function renderFeed() {
  const feedEl = document.getElementById("feed-list");
  if (!feedEl) return;

  const state = ConnectifyStore.getState();
  const me = ConnectifyStore.getCurrentUser();

  if (state.posts.length === 0) {
    feedEl.innerHTML = `
      <div class="empty-state">
        <h3>Your feed is quiet</h3>
        <p>Follow people or share your first photo to get started.</p>
      </div>
    `;
    return;
  }

  feedEl.innerHTML = state.posts
    .map((post) => {
      const author = ConnectifyStore.getUserById(post.userId) || me;
      const liked = post.likes.includes(me.id);
      const bookmarked = (post.bookmarks || []).includes(me.id);
      const previewComments = post.comments.slice(-2);

      return `
        <article class="post-card" data-post-id="${post.id}">
          <header class="post-header">
            <a href="profile.html?user=${encodeURIComponent(author.username)}" class="post-author">
              <span class="story-ring">
                <img src="${escapeHtml(author.avatar)}" alt="${escapeHtml(author.username)}" class="avatar avatar-sm" />
              </span>
              <div class="post-author-meta">
                <div class="post-author-top">
                  <span class="post-username">${escapeHtml(author.username)}</span>
                  <span class="post-dot">&bull;</span>
                  <span class="post-time">${escapeHtml(post.createdAt)}</span>
                </div>
                ${post.location ? `<span class="post-location">${escapeHtml(post.location)}</span>` : ""}
              </div>
            </a>
            <div style="display:flex;align-items:center;gap:8px;">
              ${
                post.userId === me.id
                  ? `<button type="button" class="btn btn-danger btn-sm" data-delete-post="${post.id}">Delete</button>`
                  : ""
              }
              <button type="button" class="icon-btn" data-open-post="${post.id}" aria-label="Post options">${ICONS.more}</button>
            </div>
          </header>

          <div class="post-media" data-double-like="${post.id}">
            <img src="${escapeHtml(post.image)}" alt="Post by ${escapeHtml(author.username)}" loading="lazy" />
            <div class="post-double-heart" aria-hidden="true">
              <svg width="88" height="88" viewBox="0 0 24 24" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
            </div>
          </div>

          <div class="post-actions">
            <div class="post-actions-left">
              <button type="button" class="action-btn ${liked ? "liked" : ""}" data-like-btn="${post.id}" aria-label="Like">
                ${liked ? ICONS.heartFilled : ICONS.heart}
              </button>
              <button type="button" class="action-btn" data-open-post="${post.id}" aria-label="Comments">
                ${ICONS.comment}
              </button>
              <button type="button" class="action-btn" data-share-btn="${post.id}" aria-label="Share">
                ${ICONS.share}
              </button>
            </div>
            <button type="button" class="action-btn ${bookmarked ? "bookmarked" : ""}" data-bookmark-btn="${post.id}" aria-label="Save">
              ${bookmarked ? ICONS.bookmarkFilled : ICONS.bookmark}
            </button>
          </div>

          <div class="post-body">
            <span class="post-likes" data-like-count="${post.id}">
              ${post.likes.length.toLocaleString()} ${post.likes.length === 1 ? "like" : "likes"}
            </span>
            ${
              post.caption
                ? `<p class="post-caption"><a href="profile.html?user=${encodeURIComponent(author.username)}" class="post-username">${escapeHtml(author.username)}</a>${escapeHtml(post.caption)}</p>`
                : ""
            }
            ${
              post.comments.length > 2
                ? `<button type="button" class="post-view-comments" data-open-post="${post.id}">View all ${post.comments.length} comments</button>`
                : ""
            }
            <div class="post-comments-preview">
              ${previewComments
                .map((c) => {
                  const commenter = ConnectifyStore.getUserById(c.userId) || { username: "user" };
                  return `
                    <div class="post-comment-item">
                      <span><a href="profile.html?user=${encodeURIComponent(commenter.username)}" class="post-username">${escapeHtml(commenter.username)}</a> ${escapeHtml(c.text)}</span>
                    </div>
                  `;
                })
                .join("")}
            </div>
          </div>

          <form class="post-comment-form" data-inline-comment="${post.id}">
            <input type="text" placeholder="Add a comment..." autocomplete="off" />
            <button type="submit" class="post-comment-submit">Post</button>
          </form>
        </article>
      `;
    })
    .join("");

  // Bind post interactions
  feedEl.querySelectorAll("[data-like-btn]").forEach((btn) => {
    btn.addEventListener("click", () => toggleLike(btn.getAttribute("data-like-btn")));
  });

  feedEl.querySelectorAll("[data-bookmark-btn]").forEach((btn) => {
    btn.addEventListener("click", () => toggleBookmark(btn.getAttribute("data-bookmark-btn")));
  });

  feedEl.querySelectorAll("[data-share-btn]").forEach((btn) => {
    btn.addEventListener("click", () => sharePost(btn.getAttribute("data-share-btn")));
  });

  feedEl.querySelectorAll("[data-open-post]").forEach((btn) => {
    btn.addEventListener("click", () => openPostModal(btn.getAttribute("data-open-post")));
  });

  feedEl.querySelectorAll("[data-delete-post]").forEach((btn) => {
    btn.addEventListener("click", () => deletePost(btn.getAttribute("data-delete-post")));
  });

  feedEl.querySelectorAll("[data-double-like]").forEach((media) => {
    media.addEventListener("dblclick", () => {
      const pid = media.getAttribute("data-double-like");
      toggleLike(pid, { forceLike: true });
      const heart = media.querySelector(".post-double-heart");
      if (heart) {
        heart.classList.remove("animate");
        void heart.offsetWidth;
        heart.classList.add("animate");
      }
    });
  });

  feedEl.querySelectorAll("[data-inline-comment]").forEach((form) => {
    const input = form.querySelector("input");
    const submitBtn = form.querySelector("button");
    input.addEventListener("input", () => {
      submitBtn.classList.toggle("ready", input.value.trim().length > 0);
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pid = form.getAttribute("data-inline-comment");
      if (await addComment(pid, input.value)) {
        renderFeed();
      }
    });
  });
}

function renderSuggestions() {
  const meContainer = document.getElementById("sidebar-current-user");
  const listEl = document.getElementById("suggestions-list");
  if (!meContainer || !listEl) return;

  const state = ConnectifyStore.getState();
  const me = ConnectifyStore.getCurrentUser();

  meContainer.innerHTML = `
    <a href="profile.html" class="current-user-info">
      <img src="${escapeHtml(me.avatar)}" alt="${escapeHtml(me.username)}" class="avatar avatar-md" />
      <div class="suggestion-meta">
        <span class="suggestion-username">${escapeHtml(me.username)}</span>
        <span class="suggestion-reason">${escapeHtml(me.fullName)}</span>
      </div>
    </a>
    <a href="settings.html" class="btn btn-ghost btn-sm">Switch</a>
  `;

  const others = state.users.filter((u) => u.id !== me.id).slice(0, 4);
  listEl.innerHTML = others
    .map((u) => {
      const following = isFollowing(u.id);
      return `
        <div class="suggestion-row">
          <a href="profile.html?user=${encodeURIComponent(u.username)}" class="suggestion-user">
            <img src="${escapeHtml(u.avatar)}" alt="${escapeHtml(u.username)}" class="avatar avatar-sm" />
            <div class="suggestion-meta">
              <span class="suggestion-username">${escapeHtml(u.username)}</span>
              <span class="suggestion-reason">Suggested for you</span>
            </div>
          </a>
          <button type="button" class="btn btn-sm ${following ? "btn-secondary" : "btn-ghost"}" data-follow-btn="${u.id}">
            ${following ? "Following" : "Follow"}
          </button>
        </div>
      `;
    })
    .join("");

  listEl.querySelectorAll("[data-follow-btn]").forEach((btn) => {
    btn.addEventListener("click", () => toggleFollow(btn.getAttribute("data-follow-btn")));
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  if (!document.getElementById("feed-list")) return;
  await syncBackendData();
  renderAppShell("home");
  renderStories();
  renderFeed();
  renderSuggestions();
});
