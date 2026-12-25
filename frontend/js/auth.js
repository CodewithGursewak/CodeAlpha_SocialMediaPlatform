/**
 * Connectify â€” Authentication & Validation (Login, Register, Logout)
 */

const USERNAME_REGEX = /^[a-zA-Z0-9._]{3,24}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function initPasswordToggles() {
  document.querySelectorAll(".password-toggle-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-target");
      const input = document.getElementById(targetId);
      if (!input) return;
      const isPassword = input.type === "password";
      input.type = isPassword ? "text" : "password";
      btn.textContent = isPassword ? "Hide" : "Show";
      btn.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
    });
  });
}

function showFieldError(inputEl, errorEl, message) {
  if (inputEl) {
    inputEl.classList.toggle("is-invalid", Boolean(message));
    inputEl.classList.toggle("is-valid", !message && inputEl.value.trim().length > 0);
  }
  if (errorEl) {
    errorEl.textContent = message || "";
  }
}

function initLoginPage() {
  const form = document.getElementById("login-form");
  if (!form) return;

  initPasswordToggles();

  const identifierInput = document.getElementById("login-identifier");
  const passwordInput = document.getElementById("login-password");
  const identifierError = document.getElementById("login-identifier-error");
  const passwordError = document.getElementById("login-password-error");
  const alertBox = document.getElementById("login-alert");
  const forgotBtn = document.getElementById("forgot-password-btn");
  const forgotModal = document.getElementById("forgot-password-modal");
  const closeForgotBtn = document.getElementById("close-forgot-modal");
  const forgotStep1 = document.getElementById("forgot-step-1");
  const forgotStep2 = document.getElementById("forgot-step-2");
  const forgotAlert = document.getElementById("forgot-alert");
  const forgotIdentifierInput = document.getElementById("forgot-identifier");

  if (forgotBtn && forgotModal) {
    forgotBtn.addEventListener("click", (e) => {
      e.preventDefault();
      if (forgotAlert) forgotAlert.className = "auth-alert";
      if (forgotStep1) forgotStep1.classList.remove("hidden");
      if (forgotStep2) forgotStep2.classList.add("hidden");
      if (forgotIdentifierInput && identifierInput.value.trim()) {
        forgotIdentifierInput.value = identifierInput.value.trim();
      }
      openModal("forgot-password-modal");
    });
  }

  if (closeForgotBtn) {
    closeForgotBtn.addEventListener("click", () => closeModal("forgot-password-modal"));
  }

  if (forgotModal) {
    forgotModal.addEventListener("click", (e) => {
      if (e.target === forgotModal) closeModal("forgot-password-modal");
    });
  }

  if (forgotStep1) {
    forgotStep1.addEventListener("submit", async (e) => {
      e.preventDefault();
      const idVal = forgotIdentifierInput.value.trim();
      if (!idVal) return;

      try {
        const res = await apiRequest("/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ identifier: idVal }),
        });

        forgotStep1.classList.add("hidden");
        forgotStep2.classList.remove("hidden");
        if (forgotAlert) {
          forgotAlert.className = "auth-alert success show";
          forgotAlert.textContent = res && res.resetCode
            ? `Your 6-digit reset code is: ${res.resetCode}`
            : "Reset code sent! Check your email and enter it below.";
        }
      } catch (err) {
        if (forgotAlert) {
          forgotAlert.className = "auth-alert error show";
          forgotAlert.textContent = err.message || "Could not generate reset code.";
        }
      }
    });
  }

  if (forgotStep2) {
    forgotStep2.addEventListener("submit", async (e) => {
      e.preventDefault();
      const idVal = forgotIdentifierInput.value.trim();
      const code = document.getElementById("reset-code-input").value.trim();
      const newPassword = document.getElementById("reset-new-password").value;
      const confirmPassword = document.getElementById("reset-confirm-password").value;

      if (newPassword.length < 6) {
        if (forgotAlert) {
          forgotAlert.className = "auth-alert error show";
          forgotAlert.textContent = "Password must be at least 6 characters.";
        }
        return;
      }
      if (newPassword !== confirmPassword) {
        if (forgotAlert) {
          forgotAlert.className = "auth-alert error show";
          forgotAlert.textContent = "Passwords do not match.";
        }
        return;
      }

      try {
        const res = await apiRequest("/auth/reset-password", {
          method: "POST",
          body: JSON.stringify({ identifier: idVal, code, newPassword }),
        });

        closeModal("forgot-password-modal");
        forgotStep2.reset();
        if (alertBox) {
          alertBox.className = "auth-alert success show";
          alertBox.textContent = (res && res.message) || "Password updated! You can now log in.";
        }
        showToast("Password reset successful!", "success");
      } catch (err) {
        if (forgotAlert) {
          forgotAlert.className = "auth-alert error show";
          forgotAlert.textContent = err.message || "Invalid or expired reset code.";
        }
      }
    });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    let valid = true;

    const identifier = identifierInput.value.trim();
    const password = passwordInput.value;

    if (!identifier) {
      showFieldError(identifierInput, identifierError, "Please enter your username or email.");
      valid = false;
    } else {
      showFieldError(identifierInput, identifierError, "");
    }

    if (!password || password.length < 6) {
      showFieldError(passwordInput, passwordError, "Password must be at least 6 characters.");
      valid = false;
    } else {
      showFieldError(passwordInput, passwordError, "");
    }

    if (!valid) return;

    try {
      const apiRes = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      });

      if (!apiRes || !apiRes.token) {
        throw new Error("Invalid server response. Please try again.");
      }

      localStorage.setItem("connectify_token", apiRes.token);
      if (apiRes.user && typeof upsertBackendUser === "function") {
        upsertBackendUser(apiRes.user, true);
      }

      if (alertBox) {
        alertBox.className = "auth-alert success show";
        alertBox.textContent = "Welcome back! Redirecting to your feed...";
      }
      setTimeout(() => {
        window.location.href = "home.html";
      }, 650);
    } catch (err) {
      if (alertBox) {
        alertBox.className = "auth-alert error show";
        alertBox.textContent = err.message || "Invalid credentials.";
      }
    }
  });
}

function initRegisterPage() {
  const form = document.getElementById("register-form");
  if (!form) return;

  initPasswordToggles();

  const fullNameInput = document.getElementById("reg-fullname");
  const usernameInput = document.getElementById("reg-username");
  const emailInput = document.getElementById("reg-email");
  const passwordInput = document.getElementById("reg-password");
  const confirmInput = document.getElementById("reg-confirm-password");
  const avatarInput = document.getElementById("reg-avatar");
  const avatarPreview = document.getElementById("reg-avatar-preview");
  const alertBox = document.getElementById("register-alert");

  let uploadedAvatarDataUrl = "images/default-profile.png";

  if (avatarInput && avatarPreview) {
    avatarInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        showToast("Please select a valid image file.", "error");
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        uploadedAvatarDataUrl = ev.target.result;
        avatarPreview.src = uploadedAvatarDataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  // Live username regex validation
  usernameInput.addEventListener("input", () => {
    const val = usernameInput.value.trim();
    const errEl = document.getElementById("reg-username-error");
    if (!val) {
      showFieldError(usernameInput, errEl, "");
      return;
    }
    if (!USERNAME_REGEX.test(val)) {
      showFieldError(
        usernameInput,
        errEl,
        "3â€“24 chars: letters, numbers, dots (.) and underscores (_) only."
      );
    } else {
      showFieldError(usernameInput, errEl, "");
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    let valid = true;

    const fullName = fullNameInput.value.trim();
    const username = usernameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirm = confirmInput.value;

    if (fullName.length < 2) {
      showFieldError(fullNameInput, document.getElementById("reg-fullname-error"), "Enter your full name.");
      valid = false;
    } else {
      showFieldError(fullNameInput, document.getElementById("reg-fullname-error"), "");
    }

    if (!USERNAME_REGEX.test(username)) {
      showFieldError(
        usernameInput,
        document.getElementById("reg-username-error"),
        "Username must be 3â€“24 characters using only letters, numbers, dots, and underscores."
      );
      valid = false;
    } else {
      showFieldError(usernameInput, document.getElementById("reg-username-error"), "");
    }

    if (!EMAIL_REGEX.test(email)) {
      showFieldError(emailInput, document.getElementById("reg-email-error"), "Enter a valid email address.");
      valid = false;
    } else {
      showFieldError(emailInput, document.getElementById("reg-email-error"), "");
    }

    if (password.length < 6) {
      showFieldError(passwordInput, document.getElementById("reg-password-error"), "Password must be at least 6 characters.");
      valid = false;
    } else {
      showFieldError(passwordInput, document.getElementById("reg-password-error"), "");
    }

    if (confirm !== password || !confirm) {
      showFieldError(confirmInput, document.getElementById("reg-confirm-error"), "Passwords do not match.");
      valid = false;
    } else {
      showFieldError(confirmInput, document.getElementById("reg-confirm-error"), "");
    }

    if (!valid) return;

    try {
      const apiRes = await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({ fullName, username, email, password, avatar: uploadedAvatarDataUrl }),
      });

      if (!apiRes || !apiRes.token) {
        throw new Error("Could not register account. Please try again.");
      }

      localStorage.setItem("connectify_token", apiRes.token);
      if (apiRes.user && typeof upsertBackendUser === "function") {
        upsertBackendUser(apiRes.user, true);
      }

      if (alertBox) {
        alertBox.className = "auth-alert success show";
        alertBox.textContent = "Account created! Taking you to your feed...";
      }
      setTimeout(() => {
        window.location.href = "home.html";
      }, 700);
    } catch (err) {
      if (alertBox) {
        alertBox.className = "auth-alert error show";
        alertBox.textContent = err.message || "Could not create account.";
      }
    }
  });
}

function logoutUser() {
  localStorage.removeItem("connectify_token");
  localStorage.removeItem(STORAGE_KEY);
  showToast("Signed out successfully.", "info");
  setTimeout(() => {
    window.location.href = "login.html";
  }, 500);
}

document.addEventListener("DOMContentLoaded", () => {
  initLoginPage();
  initRegisterPage();
});
