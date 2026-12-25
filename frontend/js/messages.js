/**
 * Connectify â€” Direct Messages & Chat Interface
 */

function initMessagesPage() {
  const shell = document.getElementById("messages-shell");
  if (!shell) return;

  renderAppShell("messages");

  const convListEl = document.getElementById("conversations-list");
  const convSearchInput = document.getElementById("conversations-search-input");
  const chatHeaderEl = document.getElementById("chat-header");
  const chatMessagesEl = document.getElementById("chat-messages");
  const chatForm = document.getElementById("chat-form");
  const chatInput = document.getElementById("chat-input");

  const state = ConnectifyStore.getState();
  const me = ConnectifyStore.getCurrentUser();

  // Support opening a specific user's thread via ?user=username
  const params = new URLSearchParams(window.location.search);
  const targetUsername = params.get("user");
  let activeConvId = state.conversations[0]?.id || null;

  if (targetUsername) {
    const targetUser = ConnectifyStore.getUserByUsername(targetUsername);
    if (targetUser && targetUser.id !== me.id) {
      let existing = state.conversations.find((c) => c.userId === targetUser.id);
      if (!existing) {
        existing = {
          id: `conv_${Date.now()}`,
          userId: targetUser.id,
          online: true,
          unread: false,
          messages: [],
        };
        state.conversations.unshift(existing);
        ConnectifyStore.saveState(state);
      }
      activeConvId = existing.id;
    }
  }

  const renderConversations = (filter = "") => {
    const q = filter.trim().toLowerCase();
    const list = state.conversations.filter((c) => {
      const u = ConnectifyStore.getUserById(c.userId);
      if (!u) return false;
      return !q || u.username.toLowerCase().includes(q) || u.fullName.toLowerCase().includes(q);
    });

    if (list.length === 0) {
      convListEl.innerHTML = `<p class="text-sm text-muted" style="padding:18px;text-align:center;">No conversations found.</p>`;
      return;
    }

    convListEl.innerHTML = list
      .map((conv) => {
        const u = ConnectifyStore.getUserById(conv.userId);
        const lastMsg = conv.messages[conv.messages.length - 1];
        return `
          <button type="button" class="conversation-item ${conv.id === activeConvId ? "active" : ""} ${conv.unread ? "unread" : ""}" data-conv-id="${conv.id}">
            <div class="conversation-avatar-wrap">
              <img src="${escapeHtml(u.avatar)}" alt="${escapeHtml(u.username)}" class="avatar avatar-md" />
              ${conv.online ? `<span class="online-dot"></span>` : ""}
            </div>
            <div class="conversation-meta">
              <div class="conversation-top">
                <span class="conversation-name">${escapeHtml(u.fullName)}</span>
                <span class="conversation-time">${lastMsg ? escapeHtml(lastMsg.time) : ""}</span>
              </div>
              <p class="conversation-preview">${lastMsg ? escapeHtml(lastMsg.text) : "Start a conversation"}</p>
            </div>
          </button>
        `;
      })
      .join("");

    convListEl.querySelectorAll("[data-conv-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeConvId = btn.getAttribute("data-conv-id");
        const conv = state.conversations.find((c) => c.id === activeConvId);
        if (conv) conv.unread = false;
        ConnectifyStore.saveState(state);
        shell.classList.add("chat-active");
        renderConversations(convSearchInput.value);
        renderChat();
      });
    });
  };

  const renderChat = () => {
    const conv = state.conversations.find((c) => c.id === activeConvId);
    if (!conv) {
      chatHeaderEl.innerHTML = `<span class="font-semibold">Select a conversation</span>`;
      chatMessagesEl.innerHTML = `<div class="empty-state"><h3>Your Messages</h3><p>Send private photos and messages to a friend.</p></div>`;
      return;
    }

    const peer = ConnectifyStore.getUserById(conv.userId);
    chatHeaderEl.innerHTML = `
      <div class="chat-header-user">
        <button type="button" class="icon-btn" id="mobile-chat-back" aria-label="Back to conversations" style="display:none;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <a href="profile.html?user=${encodeURIComponent(peer.username)}" class="chat-header-user">
          <img src="${escapeHtml(peer.avatar)}" alt="${escapeHtml(peer.username)}" class="avatar avatar-sm" />
          <div>
            <div class="font-semibold text-sm">${escapeHtml(peer.fullName)}</div>
            <div class="text-xs text-muted">${conv.online ? "Active now" : `@${escapeHtml(peer.username)}`}</div>
          </div>
        </a>
      </div>
      <a href="profile.html?user=${encodeURIComponent(peer.username)}" class="btn btn-secondary btn-sm">View Profile</a>
    `;

    const backBtn = document.getElementById("mobile-chat-back");
    if (backBtn && window.innerWidth <= 767) {
      backBtn.style.display = "inline-flex";
      backBtn.addEventListener("click", () => shell.classList.remove("chat-active"));
    }

    if (conv.messages.length === 0) {
      chatMessagesEl.innerHTML = `<div class="empty-state"><h3>Say hello to ${escapeHtml(peer.fullName)}</h3><p>Send your first message below.</p></div>`;
    } else {
      chatMessagesEl.innerHTML = conv.messages
        .map((m) => {
          const mine = m.senderId === me.id;
          return `
            <div class="chat-bubble-row ${mine ? "mine" : ""}">
              ${!mine ? `<img src="${escapeHtml(peer.avatar)}" alt="${escapeHtml(peer.username)}" class="avatar avatar-xs" />` : ""}
              <div>
                <div class="chat-bubble">${escapeHtml(m.text)}</div>
                <div class="chat-bubble-time" style="${mine ? "text-align:right;" : ""}">${escapeHtml(m.time)}</div>
              </div>
            </div>
          `;
        })
        .join("");
      chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
    }
  };

  convSearchInput.addEventListener("input", () => {
    renderConversations(convSearchInput.value);
  });

  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text || !activeConvId) return;

    const conv = state.conversations.find((c) => c.id === activeConvId);
    if (!conv) return;

    const now = new Date();
    const timeLabel = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    conv.messages.push({
      id: `m_${Date.now()}`,
      senderId: me.id,
      text,
      time: timeLabel,
    });
    conv.unread = false;
    ConnectifyStore.saveState(state);

    apiRequest(`/messages/${conv.userId}`, {
      method: "POST",
      body: JSON.stringify({ text }),
    }).catch(() => {});

    chatInput.value = "";
    renderConversations(convSearchInput.value);
    renderChat();
  });

  renderConversations();
  renderChat();
}

document.addEventListener("DOMContentLoaded", initMessagesPage);
