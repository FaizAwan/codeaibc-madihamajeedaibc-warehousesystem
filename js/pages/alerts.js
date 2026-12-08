var AlertsPage = (function () {
  function render(root, user) {
    var list = Stock.lowStockItems(user.tenantId);
    var badge = document.getElementById('alertBadge');
    if (badge) {
      badge.textContent = list.length;
      badge.classList.toggle('zero', list.length === 0);
    }
    var rows = list.map(function (i) {
      return '<tr><td>' + UI.esc(i.sku) + '</td><td>' + UI.esc(i.name) + '</td><td class="low">' + Stock.totalQty(user.tenantId, i.id) + '</td><td>' + UI.esc(i.reorderLevel) + '</td></tr>';
    }).join('');
    root.innerHTML =
      '<h1>Low-stock alerts</h1>' +
      (list.length === 0
        ? '<div class="empty">All items are above their reorder level.</div>'
        : '<div class="table-wrap"><table><thead><tr><th>SKU</th><th>Name</th><th>On hand</th><th>Reorder level</th></tr></thead><tbody>' + rows + '</tbody></table></div>');
  }
  return { render: render };
})();