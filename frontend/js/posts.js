/**
 * Connectify â€” Posts Creation, Detail Modal & Sharing
 */

function sharePost(postId) {
  const baseUrl = window.location.href.split("?")[0].split("#")[0];
  const shareUrl = `${baseUrl}?post=${postId}`;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(shareUrl).catch(() => {});
  } else {
    const tmp = document.createElement("textarea");
    tmp.value = shareUrl;
    tmp.style.position = "fixed";
    tmp.style.opacity = "0";
    document.body.appendChild(tmp);
    tmp.select();
    try {
      document.execCommand("copy");
    } catch (_) {}
    tmp.remove();
  }
  showToast("Post link copied to clipboard!", "success");
}

async function deletePost(postId) {
  const state = ConnectifyStore.getState();
  const me = ConnectifyStore.getCurrentUser();
  const post = state.posts.find((p) => p.id === postId);
  if (!post || post.userId !== me.id) return false;

  if (!window.confirm("Delete this post? This action cannot be undone.")) {
    return false;
  }

  try {
    await apiRequest(`/posts/${postId}`, {
      method: "DELETE",
    });
  } catch (err) {
    if (!String(postId).startsWith("p_") && API_CONFIG.USE_BACKEND) {
      showToast(err.message || "Could not delete post.", "error");
      return false;
    }
  }

  const latestState = ConnectifyStore.getState();
  latestState.posts = latestState.posts.filter((p) => p.id !== postId);
  ConnectifyStore.saveState(latestState);

  showToast("Post deleted.", "info");

  if (typeof renderFeed === "function") renderFeed();
  if (typeof renderProfilePage === "function") renderProfilePage();
  if (typeof window.renderExploreGrid === "function") window.renderExploreGrid();
  return true;
}

function openPostModal(postId) {
  const dialog = document.getElementById("post-detail-dialog");
  if (!dialog) return;

  const state = ConnectifyStore.getState();
  const me = ConnectifyStore.getCurrentUser();
  const post = state.posts.find((p) => p.id === postId);
  if (!post) return;

  const author = ConnectifyStore.getUserById(post.userId) || me;
  const liked = post.likes.includes(me.id);
  const bookmarked = (post.bookmarks || []).includes(me.id);

  const commentsHtml = post.comments
    .map((c) => {
      const commenter = ConnectifyStore.getUserById(c.userId) || {
        username: "user",
        avatar: "images/default-profile.png",
      };
      const canDelete = c.userId === me.id || post.userId === me.id;
      return `
        <div class="comment-row" data-comment-id="${c.id}">
          <div class="comment-row-body">
            <a href="profile.html?user=${encodeURIComponent(commenter.username)}">
              <img src="${escapeHtml(commenter.avatar)}" alt="${escapeHtml(commenter.username)}" class="avatar avatar-sm" />
            </a>
            <div>
              <div>
                <a href="profile.html?user=${encodeURIComponent(commenter.username)}" class="post-username">${escapeHtml(commenter.username)}</a>
                <span>${escapeHtml(c.text)}</span>
              </div>
              <span class="text-xs text-muted">${escapeHtml(c.createdAt)}</span>
            </div>
          </div>
          ${
            canDelete
              ? `<button type="button" class="comment-delete-btn" data-delete-comment="${c.id}">Delete</button>`
              : ""
          }
        </div>
      `;
    })
    .join("");

  dialog.innerHTML = `
    <div class="post-modal-split">
      <div class="post-modal-media">
        <img src="${escapeHtml(post.image)}" alt="Post by ${escapeHtml(author.username)}" />
      </div>
      <div class="post-modal-sidebar">
        <div class="post-header" style="border-bottom:1px solid var(--border-light);">
          <a href="profile.html?user=${encodeURIComponent(author.username)}" class="post-author">
            <img src="${escapeHtml(author.avatar)}" alt="${escapeHtml(author.username)}" class="avatar avatar-sm" />
            <div class="post-author-meta">
              <span class="post-username">${escapeHtml(author.username)}</span>
              ${post.location ? `<span class="post-location">${escapeHtml(post.location)}</span>` : ""}
            </div>
          </a>
          <div style="display:flex;align-items:center;gap:8px;">
            ${
              post.userId === me.id
                ? `<button type="button" class="btn btn-danger btn-sm" id="delete-post-modal-btn">Delete</button>`
                : ""
            }
            <button type="button" class="icon-btn" id="close-post-detail-btn" aria-label="Close modal">${ICONS.close}</button>
          </div>
        </div>

        <div class="post-modal-comments" id="modal-comments-list">
          ${
            post.caption
              ? `
            <div class="comment-row">
              <div class="comment-row-body">
                <img src="${escapeHtml(author.avatar)}" alt="${escapeHtml(author.username)}" class="avatar avatar-sm" />
                <div>
                  <span class="post-username">${escapeHtml(author.username)}</span>
                  <span>${escapeHtml(post.caption)}</span>
                  <div class="text-xs text-muted" style="margin-top:2px;">${escapeHtml(post.createdAt)}</div>
                </div>
              </div>
            </div>`
              : ""
          }
          ${commentsHtml || `<p class="text-sm text-muted" style="padding:12px 0;">No comments yet. Start the conversation!</p>`}
        </div>

        <div style="border-top:1px solid var(--border-light);">
          <div class="post-actions">
            <div class="post-actions-left">
              <button type="button" class="action-btn ${liked ? "liked" : ""}" data-like-btn="${post.id}" aria-label="Like">
                ${liked ? ICONS.heartFilled : ICONS.heart}
              </button>
              <button type="button" class="action-btn" id="modal-focus-comment" aria-label="Comment">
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
          <div style="padding:0 14px 10px;">
            <span class="post-likes" data-like-count="${post.id}">${post.likes.length.toLocaleString()} ${post.likes.length === 1 ? "like" : "likes"}</span>
          </div>
          <form class="post-comment-form" id="modal-comment-form">
            <input type="text" id="modal-comment-input" placeholder="Add a comment..." autocomplete="off" />
            <button type="submit" class="post-comment-submit ready">Post</button>
          </form>
        </div>
      </div>
    </div>
  `;

  openModal("post-detail-modal");

  document.getElementById("close-post-detail-btn").addEventListener("click", () => {
    closeModal("post-detail-modal");
  });

  const deletePostBtn = document.getElementById("delete-post-modal-btn");
  if (deletePostBtn) {
    deletePostBtn.addEventListener("click", async () => {
      if (await deletePost(post.id)) {
        closeModal("post-detail-modal");
      }
    });
  }

  dialog.querySelector(`[data-like-btn="${post.id}"]`).addEventListener("click", () => toggleLike(post.id));
  dialog.querySelector(`[data-bookmark-btn="${post.id}"]`).addEventListener("click", () => toggleBookmark(post.id));
  dialog.querySelector(`[data-share-btn="${post.id}"]`).addEventListener("click", () => sharePost(post.id));

  document.getElementById("modal-focus-comment").addEventListener("click", () => {
    document.getElementById("modal-comment-input").focus();
  });

  dialog.querySelectorAll("[data-delete-comment]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const cid = btn.getAttribute("data-delete-comment");
      if (await deleteComment(post.id, cid)) {
        openPostModal(post.id);
        if (typeof renderFeed === "function") renderFeed();
      }
    });
  });

  document.getElementById("modal-comment-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("modal-comment-input");
    const added = await addComment(post.id, input.value);
    if (added) {
      openPostModal(post.id);
      if (typeof renderFeed === "function") renderFeed();
    }
  });
}

function createPostFormMarkup() {
  const me = ConnectifyStore.getCurrentUser();
  return `
    <form id="create-post-form">
      <div class="upload-dropzone" id="upload-dropzone" style="min-height:240px;border-radius:var(--radius-md);border:1px dashed var(--border-color);margin-bottom:16px;">
        <input type="file" id="post-image-input" accept="image/*" class="sr-only" />
        <div class="upload-placeholder" id="upload-placeholder">
          <div class="upload-icon-circle">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
          </div>
          <div>
            <p class="font-semibold">Drag & drop a photo here</p>
            <p class="text-xs text-muted" style="margin-top:4px;">or click to browse from your device (JPG, PNG, WebP)</p>
          </div>
          <span class="btn btn-primary btn-sm">Select from computer</span>
        </div>
        <div class="upload-preview-wrap hidden" id="upload-preview-wrap">
          <img id="post-image-preview" src="" alt="Post preview" />
          <button type="button" class="upload-change-btn" id="change-image-btn">Change photo</button>
        </div>
      </div>

      <div class="create-post-author">
        <img src="${escapeHtml(me.avatar)}" alt="${escapeHtml(me.username)}" class="avatar avatar-sm" />
        <span class="font-semibold text-sm">${escapeHtml(me.username)}</span>
      </div>

      <div class="form-group">
        <label class="form-label" for="post-caption-input">Caption</label>
        <textarea id="post-caption-input" class="form-control" maxlength="500" placeholder="Write a caption..."></textarea>
        <div class="caption-counter"><span id="caption-char-count">0</span>/500</div>
      </div>

      <div class="form-group">
        <label class="form-label" for="post-location-input">Location (optional)</label>
        <input type="text" id="post-location-input" class="form-control" placeholder="e.g. San Francisco, CA" />
      </div>

      <div class="create-post-actions">
        <button type="button" class="btn btn-secondary" id="cancel-create-post-btn">Cancel</button>
        <button type="submit" class="btn btn-gradient" id="publish-post-btn">Publish</button>
      </div>
    </form>
  `;
}

function bindCreatePostForm(onSuccess, onCancel) {
  const form = document.getElementById("create-post-form");
  if (!form) return;

  const dropzone = document.getElementById("upload-dropzone");
  const fileInput = document.getElementById("post-image-input");
  const placeholder = document.getElementById("upload-placeholder");
  const previewWrap = document.getElementById("upload-preview-wrap");
  const previewImg = document.getElementById("post-image-preview");
  const changeBtn = document.getElementById("change-image-btn");
  const captionInput = document.getElementById("post-caption-input");
  const charCount = document.getElementById("caption-char-count");
  const locationInput = document.getElementById("post-location-input");
  const cancelBtn = document.getElementById("cancel-create-post-btn");

  let selectedImageData = "";

  const handleFile = (file) => {
    if (!file || !file.type.startsWith("image/")) {
      showToast("Please select a valid image file.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      selectedImageData = ev.target.result;
      previewImg.src = selectedImageData;
      placeholder.classList.add("hidden");
      previewWrap.classList.remove("hidden");
    };
    reader.readAsDataURL(file);
  };

  dropzone.addEventListener("click", (e) => {
    if (e.target === changeBtn || !selectedImageData) {
      fileInput.click();
    }
  });

  if (changeBtn) {
    changeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      fileInput.click();
    });
  }

  fileInput.addEventListener("change", (e) => {
    if (e.target.files[0]) handleFile(e.target.files[0]);
  });

  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("dragover");
  });

  dropzone.addEventListener("dragleave", () => {
    dropzone.classList.remove("dragover");
  });

  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
    if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  });

  captionInput.addEventListener("input", () => {
    charCount.textContent = captionInput.value.length;
  });

  cancelBtn.addEventListener("click", () => {
    if (onCancel) onCancel();
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!selectedImageData) {
      showToast("Please upload an image before publishing.", "error");
      return;
    }

    const caption = captionInput.value.trim();
    const location = locationInput.value.trim();
    const state = ConnectifyStore.getState();
    const me = ConnectifyStore.getCurrentUser();

    const newPost = {
      id: `p_${Date.now()}`,
      userId: me.id,
      image: selectedImageData,
      caption,
      location,
      category: "lifestyle",
      createdAt: "Just now",
      likes: [],
      bookmarks: [],
      comments: [],
    };

    state.posts.unshift(newPost);
    ConnectifyStore.saveState(state);

    try {
      const res = await apiRequest("/posts", {
        method: "POST",
        body: JSON.stringify({ image: selectedImageData, caption, location }),
      });
      if (res && res.post) {
        const latestState = ConnectifyStore.getState();
        const created = latestState.posts.find((p) => p.id === newPost.id);
        if (created) {
          created.id = res.post._id || res.post.id;
          if (res.post.image) created.image = resolveMediaUrl(res.post.image);
          ConnectifyStore.saveState(latestState);
        }
      }
    } catch (_) {}

    showToast("Post published!", "success");
    if (onSuccess) onSuccess(newPost);
  });
}

function openCreatePostModal() {
  const body = document.getElementById("quick-create-body");
  if (!body) {
    window.location.href = "create_post.html";
    return;
  }
  body.innerHTML = createPostFormMarkup();
  openModal("quick-create-modal");

  bindCreatePostForm(
    () => {
      closeModal("quick-create-modal");
      if (typeof renderFeed === "function") renderFeed();
      if (typeof renderProfilePage === "function") renderProfilePage();
    },
    () => closeModal("quick-create-modal")
  );
}

document.addEventListener("DOMContentLoaded", () => {
  const pageContainer = document.getElementById("create-post-page-root");
  if (pageContainer) {
    renderAppShell("create");
    pageContainer.innerHTML = createPostFormMarkup();
    bindCreatePostForm(
      () => {
        window.location.href = "home.html";
      },
      () => {
        window.location.href = "home.html";
      }
    );
  }
});
