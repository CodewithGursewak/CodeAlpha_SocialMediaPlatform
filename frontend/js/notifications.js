/**
 * Connectify â€” Notifications Page
 */

function renderNotificationsPage() {
  const listEl = document.getElementById("notifications-list");
  if (!listEl) return;

  const state = ConnectifyStore.getState();
  const markAllBtn = document.getElementById("mark-all-read-btn");

  if (state.notifications.length === 0) {
    listEl.innerHTML = `<div class="empty-state"><h3>All caught up</h3><p>New likes, comments, and followers will appear here.</p></div>`;
    return;
  }

  listEl.innerHTML = state.notifications
    .map((n) => {
      const actor = ConnectifyStore.getUserById(n.actorId) || {
        id: n.actorId,
        username: "user",
        avatar: "images/default-profile.png",
      };
      const post = n.postId ? state.posts.find((p) => p.id === n.postId) : null;
      const following = isFollowing(actor.id);

      let actionControl = "";
      if (n.type === "follow") {
        actionControl = `
          <button type="button" class="btn btn-sm ${following ? "btn-secondary" : "btn-primary"}" data-follow-btn="${actor.id}">
            ${following ? "Following" : "Follow Back"}
          </button>
        `;
      } else if (post) {
        actionControl = `
          <button type="button" data-open-post="${post.id}" aria-label="View post">
            <img src="${escapeHtml(post.image)}" alt="Post thumbnail" class="notification-thumb" />
          </button>
        `;
      }

      return `
        <div class="notification-item ${n.unread ? "unread" : ""}">
          <div class="notification-left">
            <a href="profile.html?user=${encodeURIComponent(actor.username)}">
              <img src="${escapeHtml(actor.avatar)}" alt="${escapeHtml(actor.username)}" class="avatar avatar-md" />
            </a>
            <div class="notification-text">
              <a href="profile.html?user=${encodeURIComponent(actor.username)}" class="font-semibold">${escapeHtml(actor.username)}</a>
              ${escapeHtml(n.text)}
              <span class="notification-time">${escapeHtml(n.time)}</span>
            </div>
          </div>
          ${actionControl}
        </div>
      `;
    })
    .join("");

  listEl.querySelectorAll("[data-follow-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      toggleFollow(btn.getAttribute("data-follow-btn"));
    });
  });

  listEl.querySelectorAll("[data-open-post]").forEach((btn) => {
    btn.addEventListener("click", () => openPostModal(btn.getAttribute("data-open-post")));
  });

  if (markAllBtn) {
    markAllBtn.onclick = () => {
      state.notifications.forEach((n) => (n.unread = false));
      ConnectifyStore.saveState(state);
      renderAppShell("notifications");
      renderNotificationsPage();
      showToast("All notifications marked as read.", "success");
    };
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  if (!document.getElementById("notifications-list")) return;
  await syncBackendData();
  renderAppShell("notifications");
  renderNotificationsPage();
});
