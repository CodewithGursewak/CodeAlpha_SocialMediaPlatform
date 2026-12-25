/**
 * Connectify â€” User Search Drawer & Explore Page Discovery
 */

function renderSearchUserList(container, query) {
  if (!container) return;
  const state = ConnectifyStore.getState();
  const me = ConnectifyStore.getCurrentUser();
  const q = String(query || "").trim().toLowerCase();

  const matches = state.users.filter((u) => {
    if (!q) return u.id !== me.id;
    return (
      u.username.toLowerCase().includes(q) ||
      u.fullName.toLowerCase().includes(q)
    );
  });

  if (matches.length === 0) {
    container.innerHTML = `<p class="text-sm text-muted" style="padding:16px;text-align:center;">No users found for "${escapeHtml(query)}".</p>`;
    return;
  }

  container.innerHTML = matches
    .map((u) => {
      const following = isFollowing(u.id);
      return `
        <div class="search-result-item">
          <a href="profile.html?user=${encodeURIComponent(u.username)}" class="search-result-user">
            <img src="${escapeHtml(u.avatar)}" alt="${escapeHtml(u.username)}" class="avatar avatar-md" />
            <div class="search-result-meta">
              <span class="search-result-username">${escapeHtml(u.username)}</span>
              <span class="search-result-name">${escapeHtml(u.fullName)}</span>
            </div>
          </a>
          ${
            u.id !== me.id
              ? `<button type="button" class="btn btn-sm ${following ? "btn-secondary" : "btn-primary"}" data-follow-btn="${u.id}">${following ? "Following" : "Follow"}</button>`
              : ""
          }
        </div>
      `;
    })
    .join("");

  container.querySelectorAll("[data-follow-btn]").forEach((btn) => {
    btn.addEventListener("click", () => toggleFollow(btn.getAttribute("data-follow-btn")));
  });
}

function initSearchDrawer() {
  const drawer = document.getElementById("search-drawer");
  const openBtn = document.getElementById("nav-search-btn");
  const mobileOpenBtn = document.getElementById("mobile-search-btn");
  const closeBtn = document.getElementById("close-search-drawer");
  const input = document.getElementById("drawer-search-input");
  const results = document.getElementById("drawer-search-results");

  if (!drawer) return;

  const toggleDrawer = (forceOpen) => {
    const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : !drawer.classList.contains("open");
    drawer.classList.toggle("open", shouldOpen);
    if (shouldOpen) {
      renderSearchUserList(results, input.value);
      setTimeout(() => input.focus(), 120);
    }
  };

  if (openBtn) openBtn.addEventListener("click", () => toggleDrawer());
  if (mobileOpenBtn) mobileOpenBtn.addEventListener("click", () => toggleDrawer(true));
  if (closeBtn) closeBtn.addEventListener("click", () => toggleDrawer(false));

  if (input) {
    input.addEventListener("input", () => {
      renderSearchUserList(results, input.value);
    });
  }
}

async function initExplorePage() {
  const grid = document.getElementById("explore-grid");
  if (!grid) return;

  await syncBackendData();

  const params = new URLSearchParams(window.location.search);
  const activeTab = params.get("tab") === "reels" ? "reels" : "explore";
  renderAppShell(activeTab);

  const searchInput = document.getElementById("explore-search-input");
  const usersStrip = document.getElementById("explore-users-strip");
  const usersList = document.getElementById("explore-users-list");
  const filterButtons = document.querySelectorAll("[data-explore-filter]");

  let currentCategory = "all";

  const renderGrid = () => {
    const state = ConnectifyStore.getState();
    let posts = [...state.posts];

    if (currentCategory !== "all") {
      posts = posts.filter((p) => (p.category || "lifestyle") === currentCategory);
    }

    if (posts.length === 0) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><h3>No posts in this category</h3><p>Try another filter or create a new post.</p></div>`;
      return;
    }

    grid.innerHTML = posts
      .map((post, idx) => {
        const featuredClass = idx === 0 && posts.length >= 4 ? "featured" : "";
        return `
          <div class="explore-tile ${featuredClass}" data-open-post="${post.id}">
            <img src="${escapeHtml(post.image)}" alt="${escapeHtml(post.caption || "Explore post")}" loading="lazy" />
            ${activeTab === "reels" ? `<span class="explore-badge">Reel</span>` : ""}
            <div class="explore-tile-overlay">
              <span class="grid-stat">${ICONS.heartFilled} ${post.likes.length}</span>
              <span class="grid-stat">${ICONS.comment} ${post.comments.length}</span>
            </div>
          </div>
        `;
      })
      .join("");

    grid.querySelectorAll("[data-open-post]").forEach((tile) => {
      tile.addEventListener("click", () => openPostModal(tile.getAttribute("data-open-post")));
    });
  };

  window.renderExploreGrid = renderGrid;

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentCategory = btn.getAttribute("data-explore-filter");
      renderGrid();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q) {
        usersStrip.classList.add("hidden");
        return;
      }
      const state = ConnectifyStore.getState();
      const me = ConnectifyStore.getCurrentUser();
      const matches = state.users.filter(
        (u) =>
          u.username.toLowerCase().includes(q) ||
          u.fullName.toLowerCase().includes(q)
      );

      usersStrip.classList.remove("hidden");
      if (matches.length === 0) {
        usersList.innerHTML = `<p class="text-sm text-muted">No matching accounts found.</p>`;
        return;
      }

      usersList.innerHTML = matches
        .map((u) => {
          const following = isFollowing(u.id);
          return `
            <div class="explore-user-card">
              <a href="profile.html?user=${encodeURIComponent(u.username)}" class="search-result-user">
                <img src="${escapeHtml(u.avatar)}" alt="${escapeHtml(u.username)}" class="avatar avatar-sm" />
                <div class="search-result-meta">
                  <span class="search-result-username">${escapeHtml(u.username)}</span>
                  <span class="search-result-name">${escapeHtml(u.fullName)}</span>
                </div>
              </a>
              ${
                u.id !== me.id
                  ? `<button type="button" class="btn btn-sm ${following ? "btn-secondary" : "btn-primary"}" data-follow-btn="${u.id}">${following ? "Following" : "Follow"}</button>`
                  : ""
              }
            </div>
          `;
        })
        .join("");

      usersList.querySelectorAll("[data-follow-btn]").forEach((btn) => {
        btn.addEventListener("click", () => toggleFollow(btn.getAttribute("data-follow-btn")));
      });
    });
  }

  renderGrid();
}

document.addEventListener("DOMContentLoaded", initExplorePage);
