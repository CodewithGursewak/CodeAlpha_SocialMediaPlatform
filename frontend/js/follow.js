/**
 * Connectify â€” Follow / Unfollow Users
 */

function isFollowing(targetUserId) {
  const me = ConnectifyStore.getCurrentUser();
  return Array.isArray(me.following) && me.following.includes(targetUserId);
}

async function toggleFollow(targetUserId) {
  const state = ConnectifyStore.getState();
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

  ConnectifyStore.saveState(state);

  apiRequest(`/users/${targetUserId}/follow`, { method: "POST" })
    .then((res) => {
      if (res && typeof res.followersCount === "number") {
        document.querySelectorAll(`[data-follower-count="${targetUserId}"]`).forEach((el) => {
          el.textContent = res.followersCount;
        });
      }
    })
    .catch(() => {});

  // Sync all follow buttons for this user across the page
  document.querySelectorAll(`[data-follow-btn="${targetUserId}"]`).forEach((btn) => {
    btn.textContent = nowFollowing ? "Following" : "Follow";
    btn.classList.toggle("btn-primary", !nowFollowing);
    btn.classList.toggle("btn-secondary", nowFollowing);
  });

  // Update follower counter for target and following counter for current user in real time
  document.querySelectorAll(`[data-follower-count="${targetUserId}"]`).forEach((el) => {
    el.textContent = target.followers.length;
  });
  document.querySelectorAll(`[data-following-count="${me.id}"]`).forEach((el) => {
    el.textContent = me.following.length;
  });

  return nowFollowing;
}
