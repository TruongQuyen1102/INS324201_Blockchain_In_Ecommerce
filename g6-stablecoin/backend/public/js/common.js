/**
 * ============================================================================
 * SHARED FRONTEND HELPERS & STITCH LAYOUT SHELL (Technician Portal)
 * ============================================================================
 * - Sidebar trái KHÔNG có mục Profile (chỉ gồm 5 mục: Dashboard, Payment Gateway,
 *   User Management, Chat & Messages, Notifications).
 * - Góc trên bên phải: Bấm vào Avatar tròn -> mở menu chọn "Edit Profile"
 *   (/profile.html), "Change Password" (/change-password.html), hoặc "Logout".
 */
const API_BASE = "";

function getToken() {
  return localStorage.getItem("g6_token");
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem("g6_user") || "null");
  } catch {
    return null;
  }
}

function logout() {
  localStorage.removeItem("g6_token");
  localStorage.removeItem("g6_user");
  window.location.href = "/login.html";
}

async function apiFetch(url, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(`${API_BASE}${url}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 || res.status === 403) {
    if (!url.includes("/api/auth/login")) logout();
  }
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

function requireTechnicianAuth() {
  const token = getToken();
  const user = getUser();
  if (!token || !user || user.role !== "Technician") {
    window.location.href = "/login.html";
    return null;
  }
  return user;
}

function shortAddr(addr) {
  if (!addr) return "-";
  return addr.length > 14 ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : addr;
}

function getInitials(name) {
  if (!name) return "TQ";
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();
}

function renderShell(activePage, pageTitle, subtitleBadgeHtml = "") {
  const user = getUser() || { full_name: "Truong Quyen", email: "quyen.tech@g6.edu", role: "Technician" };
  const initials = getInitials(user.full_name);

  // Left sidebar: Đã bỏ Profile khỏi menu trái theo yêu cầu
  const navItems = [
    { id: "dashboard", href: "/dashboard.html", icon: "dashboard", label: "Dashboard" },
    { id: "payment-gateway", href: "/payment-gateway.html", icon: "account_balance_wallet", label: "Payment Gateway" },
    { id: "users", href: "/users.html", icon: "group", label: "User Management" },
    { id: "chat", href: "/chat.html", icon: "chat_bubble", label: "Chat & Messages", badgeId: "nav-chat-badge", badgeColor: "bg-primary text-white" },
  ];

  const sidebar = document.getElementById("app-sidebar");
  if (sidebar) {
    sidebar.innerHTML = `
      <div>
        <div class="px-6 py-6 border-b border-border-gray flex flex-col gap-1">
          <img src="/assets/logo.png" alt="Course logo" class="h-8 w-auto object-contain self-start" />
          <span class="text-xs text-medium-gray">Technician Portal</span>
        </div>
        <nav aria-label="Technician Portal Navigation" class="px-4 py-6 flex flex-col gap-1">
          ${navItems
            .map((n) => {
              const isActive = activePage === n.id;
              return `
                <a href="${n.href}" class="relative flex items-center justify-between px-4 py-2.5 rounded transition-colors ${
                  isActive
                    ? "bg-primary-light text-primary font-semibold"
                    : "text-slate-blue hover:bg-ice-blue hover:text-primary font-medium"
                }">
                  ${isActive ? '<span aria-hidden="true" class="absolute left-0 top-1.5 bottom-1.5 w-1 bg-primary rounded-r"></span>' : ""}
                  <span class="flex items-center gap-2.5 text-[15px]">
                    <span class="material-symbols-outlined text-[20px]">${n.icon}</span>
                    <span>${n.label}</span>
                  </span>
                  ${n.badgeId ? `<span id="${n.badgeId}" class="hidden inline-flex items-center justify-center px-2 py-0.5 ${n.badgeColor} rounded-md text-[11px] font-bold tabular-nums">0</span>` : ""}
                </a>`;
            })
            .join("")}
        </nav>
      </div>
    `;
  }

  const topbar = document.getElementById("app-topbar");
  if (topbar) {
    topbar.innerHTML = `
      <div class="flex items-center gap-4 min-w-0">
        <h1 class="text-2xl font-semibold text-navy-blue truncate">${pageTitle}</h1>
        <div id="topbar-badge-slot">${subtitleBadgeHtml}</div>
      </div>
      <div class="flex items-center gap-3 shrink-0 relative">
        <a href="/notifications.html" aria-label="Notifications" class="relative inline-flex items-center justify-center w-10 h-10 bg-white text-slate-blue border border-border-gray hover:bg-ice-blue hover:text-primary rounded transition-colors">
          <span class="material-symbols-outlined text-[20px]">notifications</span>
          <span id="topbar-notif-dot" class="hidden absolute top-2 right-2 w-2 h-2 rounded-full bg-error"></span>
        </a>

        <!-- Top-Right Avatar Dropdown -> Profile / Logout -->
        <div class="relative">
          <button id="avatar-menu-btn" type="button" onclick="toggleAvatarMenu()" class="w-10 h-10 rounded-full bg-navy-blue text-white flex items-center justify-center text-xs font-bold hover:ring-2 hover:ring-primary/40 transition">
            ${initials}
          </button>
          <div id="avatar-dropdown" class="hidden absolute right-0 mt-2 w-56 bg-white border border-border-gray rounded-xl shadow-lg py-2 z-50">
            <div class="px-4 py-2 border-b border-border-gray">
              <div class="text-sm font-bold text-navy-blue truncate">${user.full_name}</div>
              <div class="text-xs text-medium-gray truncate">${user.email}</div>
            </div>
            <a href="/profile.html" class="flex items-center gap-2.5 px-4 py-2.5 text-sm text-dark-gray hover:bg-ice-blue hover:text-primary">
              <span class="material-symbols-outlined text-[18px]">person</span>
              <span>Profile</span>
            </a>
            <div class="border-t border-border-gray my-1"></div>
            <button type="button" onclick="logout()" class="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-error hover:bg-red-50 text-left">
              <span class="material-symbols-outlined text-[18px]">logout</span>
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // Load unread badge counts quietly
  loadSidebarBadges();
}

function toggleAvatarMenu() {
  const menu = document.getElementById("avatar-dropdown");
  if (menu) menu.classList.toggle("hidden");
}

document.addEventListener("click", (e) => {
  const menu = document.getElementById("avatar-dropdown");
  const btn = document.getElementById("avatar-menu-btn");
  if (menu && btn && !menu.contains(e.target) && !btn.contains(e.target)) {
    menu.classList.add("hidden");
  }
});

async function loadSidebarBadges() {
  try {
    const [notifData, chatData] = await Promise.all([
      apiFetch("/api/technician/notifications"),
      apiFetch("/api/chat/conversations"),
    ]);
    const unreadNotifs = (notifData.notifications || []).filter((n) => !n.is_read).length;
    const notifBadge = document.getElementById("nav-notif-badge");
    const notifDot = document.getElementById("topbar-notif-dot");
    if (notifBadge && unreadNotifs > 0) {
      notifBadge.textContent = unreadNotifs;
      notifBadge.classList.remove("hidden");
    }
    if (notifDot && unreadNotifs > 0) notifDot.classList.remove("hidden");

    const openChats = (chatData.conversations || []).filter((c) => c.status !== "Closed").length;
    const chatBadge = document.getElementById("nav-chat-badge");
    if (chatBadge && openChats > 0) {
      chatBadge.textContent = openChats;
      chatBadge.classList.remove("hidden");
    }
  } catch {
    // Ignore badge errors silently
  }
}
