/**
 * Lumigram — Comments (Add & Delete)
 */

async function addComment(postId, text) {
  const trimmed = String(text || "").trim();
  if (!trimmed) return null;

  const state = LumigramStore.getState();
  const me = LumigramStore.getCurrentUser();
  const post = state.posts.find((p) => p.id === postId);
  if (!post) return null;

  const newComment = {
    id: `c_${Date.now()}`,
    userId: me.id,
    text: trimmed,
    createdAt: "Just now",
  };

  post.comments.push(newComment);
  LumigramStore.saveState(state);

  apiRequest(`/posts/${postId}/comments`, {
    method: "POST",
    body: JSON.stringify({ text: trimmed }),
  }).catch(() => {});

  return newComment;
}

async function deleteComment(postId, commentId) {
  const state = LumigramStore.getState();
  const post = state.posts.find((p) => p.id === postId);
  if (!post) return false;

  const before = post.comments.length;
  post.comments = post.comments.filter((c) => c.id !== commentId);
  if (post.comments.length === before) return false;

  LumigramStore.saveState(state);
  apiRequest(`/posts/${postId}/comments/${commentId}`, {
    method: "DELETE",
  }).catch(() => {});

  showToast("Comment deleted.", "info");
  return true;
}
