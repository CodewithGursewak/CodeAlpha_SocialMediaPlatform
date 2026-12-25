/**
 * Connectify â€” Post Likes & Bookmarks
 */

async function toggleLike(postId, options = {}) {
  const state = ConnectifyStore.getState();
  const me = ConnectifyStore.getCurrentUser();
  const post = state.posts.find((p) => p.id === postId);
  if (!post) return null;

  const idx = post.likes.indexOf(me.id);
  const willLike = idx === -1;

  if (options.forceLike && !willLike) {
    return { liked: true, count: post.likes.length };
  }

  if (willLike) {
    post.likes.push(me.id);
  } else {
    post.likes.splice(idx, 1);
  }

  ConnectifyStore.saveState(state);

  apiRequest(`/posts/${postId}/like`, { method: "POST" }).catch(() => {});

  // Sync all matching DOM like buttons & counters
  document.querySelectorAll(`[data-like-btn="${postId}"]`).forEach((btn) => {
    btn.classList.toggle("liked", willLike);
    btn.innerHTML = willLike ? ICONS.heartFilled : ICONS.heart;
    btn.classList.remove("heart-pop");
    void btn.offsetWidth;
    btn.classList.add("heart-pop");
  });

  document.querySelectorAll(`[data-like-count="${postId}"]`).forEach((el) => {
    const count = post.likes.length;
    el.textContent = `${count.toLocaleString()} ${count === 1 ? "like" : "likes"}`;
  });

  return { liked: willLike, count: post.likes.length };
}

async function toggleBookmark(postId) {
  const state = ConnectifyStore.getState();
  const me = ConnectifyStore.getCurrentUser();
  const post = state.posts.find((p) => p.id === postId);
  if (!post) return;

  if (!Array.isArray(post.bookmarks)) post.bookmarks = [];
  const idx = post.bookmarks.indexOf(me.id);
  const saved = idx === -1;

  if (saved) {
    post.bookmarks.push(me.id);
    showToast("Post saved to your collection.", "success");
  } else {
    post.bookmarks.splice(idx, 1);
    showToast("Removed from saved.", "info");
  }

  ConnectifyStore.saveState(state);
  apiRequest(`/posts/${postId}/bookmark`, { method: "POST" }).catch(() => {});

  document.querySelectorAll(`[data-bookmark-btn="${postId}"]`).forEach((btn) => {
    btn.classList.toggle("bookmarked", saved);
    btn.innerHTML = saved ? ICONS.bookmarkFilled : ICONS.bookmark;
  });
}
