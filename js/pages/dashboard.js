var DashboardPage = (function () {
  function render(root, user) {
    var items = Store.list('items', user.tenantId).filter(function (i) { return i.active; });
    var warehouses = Store.list('warehouses', user.tenantId).filter(function (w) { return w.active; });
    var suppliers = Store.list('suppliers', user.tenantId).filter(function (s) { return s.active; });
    var movements = Store.list('movements', user.tenantId);
    var today = new Date().toISOString().slice(0, 10);
    var todayCount = movements.filter(function (m) { return m.date === today; }).length;
    var lowCount = Stock.lowStockItems(user.tenantId).length;

    root.innerHTML =
      '<h1>Dashboard</h1>' +
      '<div class="stats">' +
        stat('Items', items.length) +
        stat('Warehouses', warehouses.length) +
        stat('Suppliers', suppliers.length) +
        stat('Movements today', todayCount) +
      '</div>' +
      '<div class="card"><h2>Low-stock items</h2><p>' + (lowCount === 0 ? 'No items are below their reorder level.' : lowCount + ' item(s) need reordering. See Low-stock alerts.') + '</p></div>';
  }
  function stat(label, value) {
    return '<div class="stat"><div class="num">' + value + '</div><div>' + UI.esc(label) + '</div></div>';
  }
  return { render: render };
})();