/**
 * Connectify â€” Profile, Edit Profile & Settings Pages
 */

function renderProfilePage() {
  const headerEl = document.getElementById("profile-header");
  const gridEl = document.getElementById("profile-grid");
  if (!headerEl || !gridEl) return;

  const params = new URLSearchParams(window.location.search);
  const requestedUsername = params.get("user");

  const state = ConnectifyStore.getState();
  const me = ConnectifyStore.getCurrentUser();
  const profileUser = requestedUsername
    ? ConnectifyStore.getUserByUsername(requestedUsername) || me
    : me;

  const isOwnProfile = profileUser.id === me.id;
  const userPosts = state.posts.filter((p) => p.userId === profileUser.id);
  const savedPosts = state.posts.filter((p) => (p.bookmarks || []).includes(profileUser.id));
  const following = isFollowing(profileUser.id);

  headerEl.innerHTML = `
    <div class="profile-avatar-col">
      <div class="profile-avatar-ring">
        <img src="${escapeHtml(profileUser.avatar)}" alt="${escapeHtml(profileUser.username)}" />
      </div>
    </div>

    <div class="profile-info-col">
      <div class="profile-title-row">
        <h1 class="profile-username">${escapeHtml(profileUser.username)}</h1>
        <div class="profile-actions">
          ${
            isOwnProfile
              ? `<a href="edit_profile.html" class="btn btn-secondary btn-sm">Edit profile</a>
                 <a href="settings.html" class="btn btn-secondary btn-sm">Settings</a>`
              : `<button type="button" class="btn btn-sm ${following ? "btn-secondary" : "btn-primary"}" data-follow-btn="${profileUser.id}">${following ? "Following" : "Follow"}</button>
                 <a href="messages.html?user=${encodeURIComponent(profileUser.username)}" class="btn btn-secondary btn-sm">Message</a>`
          }
        </div>
      </div>

      <div class="profile-stats">
        <span class="profile-stat-btn"><strong>${userPosts.length}</strong> posts</span>
        <button type="button" class="profile-stat-btn" id="open-followers-btn">
          <strong data-follower-count="${profileUser.id}">${(profileUser.followers || []).length}</strong> followers
        </button>
        <button type="button" class="profile-stat-btn" id="open-following-btn">
          <strong data-following-count="${profileUser.id}">${(profileUser.following || []).length}</strong> following
        </button>
      </div>

      <div class="profile-bio-block">
        <span class="profile-fullname">${escapeHtml(profileUser.fullName)}</span>
        <p class="profile-bio-text">${escapeHtml(profileUser.bio || "")}</p>
        ${
          profileUser.website
            ? `<a href="${escapeHtml(profileUser.website)}" target="_blank" rel="noopener noreferrer" class="profile-website">${escapeHtml(profileUser.website.replace(/^https?:\/\//, ""))}</a>`
            : ""
        }
      </div>
    </div>
  `;

  headerEl.querySelectorAll("[data-follow-btn]").forEach((btn) => {
    btn.addEventListener("click", () => toggleFollow(btn.getAttribute("data-follow-btn")));
  });

  const renderGridItems = (items) => {
    if (items.length === 0) {
      gridEl.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;">
          <h3>No posts yet</h3>
          <p>${isOwnProfile ? "Share your first photo to build your gallery." : "This user hasn't posted yet."}</p>
        </div>
      `;
      return;
    }

    gridEl.innerHTML = items
      .map(
        (post) => `
      <div class="profile-grid-item" data-open-post="${post.id}">
        <img src="${escapeHtml(post.image)}" alt="${escapeHtml(post.caption || "Post")}" loading="lazy" />
        <div class="grid-overlay">
          <span class="grid-stat">${ICONS.heartFilled} ${post.likes.length}</span>
          <span class="grid-stat">${ICONS.comment} ${post.comments.length}</span>
        </div>
      </div>
    `
      )
      .join("");

    gridEl.querySelectorAll("[data-open-post]").forEach((el) => {
      el.addEventListener("click", () => openPostModal(el.getAttribute("data-open-post")));
    });
  };

  renderGridItems(userPosts);

  const tabs = document.querySelectorAll("[data-profile-tab]");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const type = tab.getAttribute("data-profile-tab");
      renderGridItems(type === "saved" ? savedPosts : userPosts);
    });
  });
}

function initEditProfilePage() {
  const form = document.getElementById("edit-profile-form");
  if (!form) return;

  renderAppShell("profile");
  const state = ConnectifyStore.getState();
  const me = ConnectifyStore.getCurrentUser();

  const avatarPreview = document.getElementById("edit-avatar-preview");
  const avatarInput = document.getElementById("edit-avatar-input");
  const usernameDisplay = document.getElementById("edit-username-heading");
  const fullNameInput = document.getElementById("edit-fullname");
  const usernameInput = document.getElementById("edit-username");
  const websiteInput = document.getElementById("edit-website");
  const bioInput = document.getElementById("edit-bio");

  let nextAvatar = me.avatar;
  avatarPreview.src = me.avatar;
  usernameDisplay.textContent = me.username;
  fullNameInput.value = me.fullName || "";
  usernameInput.value = me.username || "";
  websiteInput.value = me.website || "";
  bioInput.value = me.bio || "";

  avatarInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      nextAvatar = ev.target.result;
      avatarPreview.src = nextAvatar;
    };
    reader.readAsDataURL(file);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const newUsername = usernameInput.value.trim();
    if (!/^[a-zA-Z0-9._]{3,24}$/.test(newUsername)) {
      showToast("Username must be 3â€“24 chars (letters, numbers, . or _).", "error");
      return;
    }

    const userRecord = state.users.find((u) => u.id === me.id);
    if (userRecord) {
      userRecord.fullName = fullNameInput.value.trim() || userRecord.fullName;
      userRecord.username = newUsername;
      userRecord.website = websiteInput.value.trim();
      userRecord.bio = bioInput.value.trim();
      userRecord.avatar = nextAvatar;
      ConnectifyStore.saveState(state);
    }

    apiRequest("/users/me", {
      method: "PUT",
      body: JSON.stringify({
        fullName: fullNameInput.value.trim(),
        username: newUsername,
        website: websiteInput.value.trim(),
        bio: bioInput.value.trim(),
        avatar: nextAvatar,
      }),
    }).catch(() => {});

    showToast("Profile updated!", "success");
    setTimeout(() => {
      window.location.href = "profile.html";
    }, 600);
  });
}

function initSettingsPage() {
  const accountForm = document.getElementById("settings-account-form");
  if (!accountForm) return;

  renderAppShell("settings");
  if (typeof initPasswordToggles === "function") initPasswordToggles();

  const state = ConnectifyStore.getState();
  const me = ConnectifyStore.getCurrentUser();

  const emailInput = document.getElementById("settings-email");
  const fullnameInput = document.getElementById("settings-fullname");
  const privateToggle = document.getElementById("setting-private");
  const activityToggle = document.getElementById("setting-activity");
  const emailNotifToggle = document.getElementById("setting-email-notifs");
  const passwordForm = document.getElementById("settings-password-form");
  const logoutBtn = document.getElementById("settings-logout-btn");

  emailInput.value = me.email || "";
  fullnameInput.value = me.fullName || "";
  privateToggle.checked = Boolean(me.isPrivate);
  activityToggle.checked = me.showActivity !== false;
  emailNotifToggle.checked = me.emailNotifications !== false;

  accountForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const userRecord = state.users.find((u) => u.id === me.id);
    if (userRecord) {
      userRecord.email = emailInput.value.trim();
      userRecord.fullName = fullnameInput.value.trim();
      ConnectifyStore.saveState(state);
    }
    showToast("Account details saved.", "success");
  });

  [privateToggle, activityToggle, emailNotifToggle].forEach((toggle) => {
    toggle.addEventListener("change", () => {
      const userRecord = state.users.find((u) => u.id === me.id);
      if (userRecord) {
        userRecord.isPrivate = privateToggle.checked;
        userRecord.showActivity = activityToggle.checked;
        userRecord.emailNotifications = emailNotifToggle.checked;
        ConnectifyStore.saveState(state);
      }
      showToast("Privacy preferences updated.", "info");
    });
  });

  passwordForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const current = document.getElementById("current-password").value;
    const next = document.getElementById("new-password").value;
    const confirm = document.getElementById("confirm-new-password").value;

    if (!current || next.length < 6) {
      showToast("New password must be at least 6 characters.", "error");
      return;
    }
    if (next !== confirm) {
      showToast("New passwords do not match.", "error");
      return;
    }

    const userRecord = state.users.find((u) => u.id === me.id);
    if (userRecord) {
      userRecord.password = next;
      ConnectifyStore.saveState(state);
    }
    passwordForm.reset();
    showToast("Password changed successfully.", "success");
  });

  logoutBtn.addEventListener("click", () => {
    if (typeof logoutUser === "function") {
      logoutUser();
    } else {
      window.location.href = "login.html";
    }
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  if (
    document.getElementById("profile-header") ||
    document.getElementById("edit-profile-form") ||
    document.getElementById("settings-account-form")
  ) {
    await syncBackendData();
  }
  if (document.getElementById("profile-header")) {
    renderAppShell("profile");
    renderProfilePage();
  }
  initEditProfilePage();
  initSettingsPage();
});
