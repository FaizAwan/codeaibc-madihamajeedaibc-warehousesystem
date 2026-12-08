// App shell: protects the page, shows the role badge, and routes between screens.
document.addEventListener("DOMContentLoaded", () => {
  const session = auth.current();

  // Protected page: no session means send them to login.
  if (!session) {
    window.location.replace("login.html");
    return;
  }

  // Role badge: text label, so role is not conveyed by colour alone.
  const whoami = document.getElementById("whoami");
  if (whoami) {
    const roleLabel = session.role === "admin" ? "Admin" : "User";
    whoami.innerHTML = `
      <span class="role-badge role-${session.role}">${roleLabel}</span>
      <span class="who-name">${session.name}</span>`;
  }

  // Logout: clear session fully and return to login.
  document.getElementById("logoutBtn").addEventListener("click", () => {
    logout();
    window.location.replace("login.html");
  });

  // Sidebar toggle for mobile.
  const sidebar = document.getElementById("sidebar");
  const sidebarToggle = document.getElementById("sidebarToggle");
  sidebarToggle.addEventListener("click", () => {
    const open = sidebar.classList.toggle("open");
    sidebarToggle.setAttribute("aria-expanded", String(open));
  });

  // Routes: each page renders into #pageRoot.
  const routes = {
    dashboard: { title: "Dashboard", render: () => renderDashboard() },
    items: { title: "Items", render: () => renderItems() },
    warehouses: { title: "Warehouses", render: () => renderWarehouses() },
    suppliers: { title: "Suppliers", render: () => renderSuppliers() },
    movements: { title: "Stock movements", render: () => renderMovements() },
    alerts: { title: "Low-stock alerts", render: () => renderAlerts() }
  };

  function route() {
    const name = (location.hash || "#dashboard").slice(1);
    const page = routes[name] || routes.dashboard;
    document.getElementById("pageTitle").textContent = page.title;
    document.querySelectorAll("#appNav a").forEach((a) => {
      const active = a.getAttribute("href") === "#" + name;
      a.classList.toggle("active", active);
      if (active) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    sidebar.classList.remove("open");
    sidebarToggle.setAttribute("aria-expanded", "false");
    page.render();
  }

  window.addEventListener("hashchange", route);
  route();
});