// App router: shows the page for the hash, enforces the role menu, and handles logout.
(function () {
  var user = Auth.current();
  if (!user) { window.location.href = 'login.html'; return; }

  var root = document.getElementById('pageRoot');
  var sidebar = document.getElementById('sidebar');
  document.getElementById('whoami').textContent = user.businessName + ' · ' + user.ownerName + ' (' + user.role + ')';

  // Role check: Storekeepers do not see manager-only menu items
  document.querySelectorAll('#appNav a[data-role="manager"]').forEach(function (a) {
    if (user.role !== 'manager') a.hidden = true;
  });

  var pages = {
    dashboard: DashboardPage,
    items: ItemsPage,
    warehouses: WarehousesPage,
    suppliers: SuppliersPage,
    movements: MovementsPage,
    alerts: AlertsPage
  };

  function route() {
    var name = (location.hash || '#dashboard').slice(1);
    if (!pages[name]) name = 'dashboard';
    var allowed = !(user.role !== 'manager' && ['items', 'warehouses', 'suppliers'].indexOf(name) !== -1);
    if (!allowed) { root.innerHTML = '<div class="empty">Your role cannot open this page.</div>'; return; }
    document.querySelectorAll('#appNav a').forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('data-page') === name);
    });
    pages[name].render(root, user);
    sidebar.classList.remove('open');
    document.getElementById('sidebarToggle').setAttribute('aria-expanded', 'false');
  }

  window.addEventListener('hashchange', route);
  route();

  document.getElementById('sidebarToggle').addEventListener('click', function () {
    var open = sidebar.classList.toggle('open');
    this.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  document.getElementById('logoutBtn').addEventListener('click', function () {
    Auth.logout();
    window.location.href = 'index.html';
  });
})();