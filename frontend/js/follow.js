/**
 * Lumigram — Follow / Unfollow Users
 */

function isFollowing(targetUserId) {
  const me = LumigramStore.getCurrentUser();
  return Array.isArray(me.following) && me.following.includes(targetUserId);
}

async function toggleFollow(targetUserId) {
  const state = LumigramStore.getState();
  const me = state.users.find((u) => u.id === state.currentUserId);
  const target = state.users.find((u) => u.id === targetUserId);
  if (!me || !target || me.id === target.id) return null;

  if (!Array.isArray(me.following)) me.following = [];
  if (!Array.isArray(target.followers)) target.followers = [];

  const idx = me.following.indexOf(targetUserId);
  const nowFollowing = idx === -1;

  if (nowFollowing) {
    me.following.push(targetUserId);
    if (!target.followers.includes(me.id)) {
      target.followers.push(me.id);
    }
    showToast(`Following @${target.username}`, "success");
  } else {
    me.following.splice(idx, 1);
    target.followers = target.followers.filter((id) => id !== me.id);
    showToast(`Unfollowed @${target.username}`, "info");
  }

  LumigramStore.saveState(state);

  apiRequest(`/users/${targetUserId}/follow`, { method: "POST" }).catch(() => {});

  // Sync all follow buttons for this user across the page
  document.querySelectorAll(`[data-follow-btn="${targetUserId}"]`).forEach((btn) => {
    btn.textContent = nowFollowing ? "Following" : "Follow";
    btn.classList.toggle("btn-primary", !nowFollowing);
    btn.classList.toggle("btn-secondary", nowFollowing);
  });

  // Update follower counter if visible on profile page
  const followerCountEl = document.querySelector(`[data-follower-count="${targetUserId}"]`);
  if (followerCountEl) {
    followerCountEl.textContent = target.followers.length;
  }

  return nowFollowing;
}
